/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  APICallValidationErrorCodes,
  ESPTransportMode,
} from "@espressif/rainmaker-base-sdk";
import { ESPRMMatterNode } from "../../src/ESPRMMatterNode";
import { ESPRMMatterBase } from "../../src/ESPRMMatterBase";
import {
  DEFAULT_MATTER_TRANSPORT_ORDER,
  ESPMatterTransportMode,
} from "../../src/utils/constants";
import { nodeMatterOnOffDeviceNodeDetails } from "../fixtures/nodeMatterOnOffDevice";
import {
  registerMatterNode,
  updateMatterNodeFromDiscoveryPayload,
  updateMatterNodeFromLostPayload,
} from "../../src/services/ESPRMMatterHelpers/MatterNodeRegistry";
import { executeMatterControl } from "../../src/services/ESPMatterTransport/executeMatterControl";

describe("[Unit Test]: Matter transport delegate", () => {
  const matterNodeId = nodeMatterOnOffDeviceNodeDetails.matter_node_id as string;

  let matterNode: ESPRMMatterNode;
  let originalAdapter: typeof ESPRMMatterBase.ESPMatterControlAdapter;

  beforeEach(() => {
    matterNode = ESPRMMatterNode.fromMatterMetaData(nodeMatterOnOffDeviceNodeDetails);
    registerMatterNode(matterNode);
    originalAdapter = ESPRMMatterBase.ESPMatterControlAdapter;
  });

  afterEach(() => {
    ESPRMMatterBase.ESPMatterControlAdapter = originalAdapter;
  });

  test("initializes Matter transport order and empty availableTransports", () => {
    expect(matterNode.transportOrder).toEqual([...DEFAULT_MATTER_TRANSPORT_ORDER]);
    expect(matterNode.availableTransports).toEqual({});
    expect(matterNode.availableTransports[ESPTransportMode.cloud]).toBeUndefined();
    expect(matterNode.availableTransports[ESPTransportMode.local]).toBeUndefined();
    expect(matterNode.availableTransports[ESPMatterTransportMode.matter_local]).toBeUndefined();
    expect(matterNode.availableTransports[ESPMatterTransportMode.matter_controller]).toBeUndefined();
  });

  test("discovery adds matter_local to availableTransports without changing transportOrder", () => {
    updateMatterNodeFromDiscoveryPayload({
      matterNodeId,
      host: "192.168.3.106",
      port: 5540,
      fabricId: "39E9663E109F8CBC",
    });

    expect(matterNode.transportOrder).toEqual([...DEFAULT_MATTER_TRANSPORT_ORDER]);
    expect(matterNode.availableTransports[ESPMatterTransportMode.matter_local]).toEqual({
      type: ESPMatterTransportMode.matter_local,
      metadata: expect.objectContaining({
        host: "192.168.3.106",
        port: 5540,
        matterNodeId,
        fabricId: "39E9663E109F8CBC",
      }),
    });
    expect(matterNode.isLocallyReachable).toBe(true);
  });

  test("discovery lost removes matter_local from availableTransports", () => {
    updateMatterNodeFromDiscoveryPayload({
      matterNodeId,
      host: "192.168.3.106",
      port: 5540,
    });
    updateMatterNodeFromLostPayload({ matterNodeId });

    expect(matterNode.availableTransports).toEqual({});
    expect(matterNode.isLocallyReachable).toBe(false);
  });

  test("executeMatterControl uses matter_local before matter_controller post-discovery", async () => {
    updateMatterNodeFromDiscoveryPayload({
      matterNodeId,
      host: "192.168.3.106",
      port: 5540,
    });
    matterNode.availableTransports[ESPMatterTransportMode.matter_controller] = {
      type: ESPMatterTransportMode.matter_controller,
      metadata: {},
    };

    const write = jest.fn().mockResolvedValue({ success: true });
    ESPRMMatterBase.ESPMatterControlAdapter = {
      read: jest.fn(),
      write,
      invoke: jest.fn(),
      subscribe: jest.fn(),
    };

    const controllerTransport = {
      setParam: jest.fn(),
      getParams: jest.fn(),
    };
    matterNode.customTransportManagers = {
      [ESPMatterTransportMode.matter_controller]: controllerTransport,
    };

    await executeMatterControl(matterNode, {
      operation: "write",
      matterNodeId,
      endpointId: 1,
      clusterId: 6,
      attributeId: 0,
      value: true,
    });

    expect(write).toHaveBeenCalledTimes(1);
    expect(write).toHaveBeenCalledWith(matterNodeId, 1, 6, 0, true);
    expect(controllerTransport.setParam).not.toHaveBeenCalled();
  });

  test("executeMatterControl prefers customTransportManagers over built-in for matter_local", async () => {
    updateMatterNodeFromDiscoveryPayload({
      matterNodeId,
      host: "192.168.3.106",
      port: 5540,
    });

    const write = jest.fn().mockResolvedValue({ success: true });
    ESPRMMatterBase.ESPMatterControlAdapter = {
      read: jest.fn(),
      write,
      invoke: jest.fn(),
      subscribe: jest.fn(),
    };

    const setParam = jest.fn().mockResolvedValue({
      status: "success",
      description: "ok",
    });
    matterNode.customTransportManagers = {
      [ESPMatterTransportMode.matter_local]: {
        setParam,
        getParams: jest.fn(),
      },
    };

    await executeMatterControl(matterNode, {
      operation: "write",
      matterNodeId,
      endpointId: 1,
      clusterId: 6,
      attributeId: 0,
      value: true,
    });

    expect(setParam).toHaveBeenCalledTimes(1);
    expect(setParam).toHaveBeenCalledWith(
      expect.objectContaining({
        transportMode: ESPMatterTransportMode.matter_local,
        operation: "write",
        matterNodeId,
        value: true,
      }),
      matterNode
    );
    expect(write).not.toHaveBeenCalled();
  });

  test("executeMatterControl falls back to custom transport when matter_local unavailable", async () => {
    const setParam = jest.fn().mockResolvedValue({
      status: "success",
      description: "ok",
    });
    const controllerTransport = {
      setParam,
      getParams: jest.fn(),
    };
    matterNode.availableTransports[ESPMatterTransportMode.matter_controller] = {
      type: ESPMatterTransportMode.matter_controller,
      metadata: {},
    };
    matterNode.customTransportManagers = {
      [ESPMatterTransportMode.matter_controller]: controllerTransport,
    };

    await executeMatterControl(matterNode, {
      operation: "write",
      matterNodeId,
      endpointId: 1,
      clusterId: 6,
      attributeId: 0,
      value: true,
    });

    expect(setParam).toHaveBeenCalledTimes(1);
    expect(setParam).toHaveBeenCalledWith(
      expect.objectContaining({
        transportMode: ESPMatterTransportMode.matter_controller,
        transportMetadata: {},
        operation: "write",
        matterNodeId,
        value: true,
      }),
      matterNode
    );
  });

  test("executeMatterControl reads via custom getParams when matter_local unavailable", async () => {
    const getParams = jest.fn().mockResolvedValue({ value: false });
    const controllerTransport = {
      setParam: jest.fn(),
      getParams,
    };
    matterNode.availableTransports[ESPMatterTransportMode.matter_controller] = {
      type: ESPMatterTransportMode.matter_controller,
      metadata: { controllerNodeId: "controller-1" },
    };
    matterNode.customTransportManagers = {
      [ESPMatterTransportMode.matter_controller]: controllerTransport,
    };

    const result = await executeMatterControl(matterNode, {
      operation: "read",
      matterNodeId,
      endpointId: 1,
      clusterId: 6,
      attributeId: 0,
    });

    expect(getParams).toHaveBeenCalledTimes(1);
    expect(getParams).toHaveBeenCalledWith(
      expect.objectContaining({
        operation: "read",
        transportMode: ESPMatterTransportMode.matter_controller,
        transportMetadata: { controllerNodeId: "controller-1" },
      }),
      matterNode
    );
    expect(result).toEqual({ value: false });
  });

  test("executeMatterControl throws NODE_UNREACHABLE when availableTransports is empty", async () => {
    matterNode.availableTransports = {};

    await expect(
      executeMatterControl(matterNode, {
        operation: "write",
        matterNodeId,
        endpointId: 1,
        clusterId: 6,
        attributeId: 0,
        value: true,
      })
    ).rejects.toMatchObject({
      code: APICallValidationErrorCodes.NODE_UNREACHABLE,
    });
  });

  test("executeMatterControl throws NODE_UNREACHABLE when transport has config but no handler", async () => {
    const unknownMode = "unknown_transport";
    matterNode.transportOrder = [unknownMode];
    matterNode.availableTransports[unknownMode] = {
      type: unknownMode,
      metadata: {},
    };
    matterNode.customTransportManagers = {};

    await expect(
      executeMatterControl(matterNode, {
        operation: "write",
        matterNodeId,
        endpointId: 1,
        clusterId: 6,
        attributeId: 0,
        value: true,
      })
    ).rejects.toMatchObject({
      code: APICallValidationErrorCodes.NODE_UNREACHABLE,
    });
  });

  test("executeMatterControl returns read value post-discovery via adapter", async () => {
    updateMatterNodeFromDiscoveryPayload({
      matterNodeId,
      host: "192.168.3.106",
      port: 5540,
    });

    const read = jest.fn().mockResolvedValue({ success: true, value: true });
    ESPRMMatterBase.ESPMatterControlAdapter = {
      read,
      write: jest.fn(),
      invoke: jest.fn(),
      subscribe: jest.fn(),
    };

    const result = await executeMatterControl(matterNode, {
      operation: "read",
      matterNodeId,
      endpointId: 1,
      clusterId: 6,
      attributeId: 0,
    });

    expect(read).toHaveBeenCalledWith(matterNodeId, 1, 6, 0);
    expect(result).toEqual({ value: true });
  });

  test("executeMatterControl invokes via adapter post-discovery", async () => {
    updateMatterNodeFromDiscoveryPayload({
      matterNodeId,
      host: "192.168.3.106",
      port: 5540,
    });

    const invoke = jest.fn().mockResolvedValue({ success: true });
    ESPRMMatterBase.ESPMatterControlAdapter = {
      read: jest.fn(),
      write: jest.fn(),
      invoke,
      subscribe: jest.fn(),
    };

    await executeMatterControl(matterNode, {
      operation: "invoke",
      matterNodeId,
      endpointId: 1,
      clusterId: 6,
      commandId: 2,
      invokePayload: { onOff: true },
    });

    expect(invoke).toHaveBeenCalledWith(matterNodeId, 1, 6, 2, { onOff: true });
  });

  test("executeMatterControl falls back when matter_local handler fails", async () => {
    matterNode.availableTransports[ESPMatterTransportMode.matter_local] = {
      type: ESPMatterTransportMode.matter_local,
      metadata: { host: "192.168.3.106", port: 5540 },
    };
    matterNode.availableTransports[ESPMatterTransportMode.matter_controller] = {
      type: ESPMatterTransportMode.matter_controller,
      metadata: {
        controllerNodeId: "controller-1",
      },
    };

    ESPRMMatterBase.ESPMatterControlAdapter = {
      read: jest.fn(),
      write: jest.fn().mockRejectedValue(new Error("local write failed")),
      invoke: jest.fn(),
      subscribe: jest.fn(),
    };

    const setParam = jest.fn().mockResolvedValue({
      status: "success",
      description: "ok",
    });
    const controllerTransport = {
      setParam,
      getParams: jest.fn(),
    };
    matterNode.customTransportManagers = {
      [ESPMatterTransportMode.matter_controller]: controllerTransport,
    };

    await executeMatterControl(matterNode, {
      operation: "write",
      matterNodeId,
      endpointId: 1,
      clusterId: 6,
      attributeId: 0,
      value: true,
    });

    expect(setParam).toHaveBeenCalledTimes(1);
  });

  test("executeMatterControl rethrows last handler error when all transports fail", async () => {
    matterNode.availableTransports[ESPMatterTransportMode.matter_local] = {
      type: ESPMatterTransportMode.matter_local,
      metadata: { host: "192.168.3.106", port: 5540 },
    };
    matterNode.availableTransports[ESPMatterTransportMode.matter_controller] = {
      type: ESPMatterTransportMode.matter_controller,
      metadata: {
        controllerNodeId: "controller-1",
      },
    };

    ESPRMMatterBase.ESPMatterControlAdapter = {
      read: jest.fn(),
      write: jest.fn().mockRejectedValue(new Error("local write failed")),
      invoke: jest.fn(),
      subscribe: jest.fn(),
    };

    const controllerTransport = {
      setParam: jest
        .fn()
        .mockRejectedValue(new Error("controller write failed")),
      getParams: jest.fn(),
    };
    matterNode.customTransportManagers = {
      [ESPMatterTransportMode.matter_controller]: controllerTransport,
    };

    await expect(
      executeMatterControl(matterNode, {
        operation: "write",
        matterNodeId,
        endpointId: 1,
        clusterId: 6,
        attributeId: 0,
        value: true,
      })
    ).rejects.toThrow("controller write failed");
  });

  test("executeMatterControl succeeds post-discovery via adapter", async () => {
    updateMatterNodeFromDiscoveryPayload({
      matterNodeId,
      host: "192.168.3.106",
      port: 5540,
    });

    const write = jest.fn().mockResolvedValue({ success: true });
    ESPRMMatterBase.ESPMatterControlAdapter = {
      read: jest.fn(),
      write,
      invoke: jest.fn(),
      subscribe: jest.fn(),
    };

    await executeMatterControl(matterNode, {
      operation: "write",
      matterNodeId,
      endpointId: 1,
      clusterId: 6,
      attributeId: 0,
      value: true,
    });

    expect(write).toHaveBeenCalledTimes(1);
    expect(write).toHaveBeenCalledWith(matterNodeId, 1, 6, 0, true);
  });
});

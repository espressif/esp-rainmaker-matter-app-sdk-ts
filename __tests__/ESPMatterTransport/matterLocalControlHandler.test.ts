/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMMatterBase } from "../../src/ESPRMMatterBase";
import { matterLocalControlHandler } from "../../src/services/ESPMatterTransport/matterLocalControlHandler";
import {
  ESPMatterTransportMode,
  MatterControlSuccessMessages,
  MatterStatusTypes,
} from "../../src/utils/constants";
import { matterControlErrorMessages } from "../../src/utils/error/errorMessages";
import type { MatterControlRequest } from "../../src/types/io/input";

describe("[Unit Test]: Matter local controller handler", () => {
  const matterNodeId = "2-1779347112689";
  const baseRequest: MatterControlRequest = {
    operation: "read",
    matterNodeId,
    endpointId: 1,
    clusterId: 6,
    transportMode: ESPMatterTransportMode.matter_local,
    transportMetadata: {},
  };

  let originalAdapter: typeof ESPRMMatterBase.ESPMatterControlAdapter;

  beforeEach(() => {
    originalAdapter = ESPRMMatterBase.ESPMatterControlAdapter;
  });

  afterEach(() => {
    ESPRMMatterBase.ESPMatterControlAdapter = originalAdapter;
  });

  test("read returns value when adapter succeeds", async () => {
    const read = jest.fn().mockResolvedValue({ success: true, value: true });
    ESPRMMatterBase.ESPMatterControlAdapter = {
      read,
      write: jest.fn(),
      invoke: jest.fn(),
      subscribe: jest.fn(),
    };

    const result = await matterLocalControlHandler({} as never, {
      ...baseRequest,
      attributeId: 0,
    });

    expect(read).toHaveBeenCalledWith(matterNodeId, 1, 6, 0);
    expect(result).toEqual({ value: true });
  });

  test("write calls adapter.write when attributeId is present", async () => {
    const write = jest.fn().mockResolvedValue({ success: true });
    ESPRMMatterBase.ESPMatterControlAdapter = {
      read: jest.fn(),
      write,
      invoke: jest.fn(),
      subscribe: jest.fn(),
    };

    const result = await matterLocalControlHandler({} as never, {
      ...baseRequest,
      operation: "write",
      attributeId: 0,
      value: false,
    });

    expect(write).toHaveBeenCalledWith(matterNodeId, 1, 6, 0, false);
    expect(result).toEqual({
      status: MatterStatusTypes.SUCCESS,
      description: MatterControlSuccessMessages.PARAM_SET,
    });
  });

  test("invoke calls adapter.invoke when commandId is present", async () => {
    const invoke = jest.fn().mockResolvedValue({ success: true });
    ESPRMMatterBase.ESPMatterControlAdapter = {
      read: jest.fn(),
      write: jest.fn(),
      invoke,
      subscribe: jest.fn(),
    };

    const invokePayload = { onOff: true };

    const result = await matterLocalControlHandler({} as never, {
      ...baseRequest,
      operation: "invoke",
      commandId: 1,
      invokePayload,
    });

    expect(invoke).toHaveBeenCalledWith(matterNodeId, 1, 6, 1, invokePayload);
    expect(result).toEqual({
      status: MatterStatusTypes.SUCCESS,
      description: MatterControlSuccessMessages.PARAM_SET,
    });
  });

  test("throws MISSING_MATTER_CONTROL_ADAPTER when adapter is not configured", async () => {
    ESPRMMatterBase.ESPMatterControlAdapter =
      undefined as unknown as typeof ESPRMMatterBase.ESPMatterControlAdapter;

    await expect(
      matterLocalControlHandler({} as never, baseRequest)
    ).rejects.toThrow(
      `[read] ${matterControlErrorMessages.MISSING_MATTER_CONTROL_ADAPTER}`
    );
  });

  test("throws MISSING_ATTRIBUTE_ID on write without attributeId", async () => {
    ESPRMMatterBase.ESPMatterControlAdapter = {
      read: jest.fn(),
      write: jest.fn(),
      invoke: jest.fn(),
      subscribe: jest.fn(),
    };

    await expect(
      matterLocalControlHandler({} as never, {
        ...baseRequest,
        operation: "write",
        value: true,
      })
    ).rejects.toThrow(
      `[write] ${matterControlErrorMessages.MISSING_ATTRIBUTE_ID}`
    );
  });

  test("throws MISSING_COMMAND_ID on invoke without commandId", async () => {
    ESPRMMatterBase.ESPMatterControlAdapter = {
      read: jest.fn(),
      write: jest.fn(),
      invoke: jest.fn(),
      subscribe: jest.fn(),
    };

    await expect(
      matterLocalControlHandler({} as never, {
        ...baseRequest,
        operation: "invoke",
      })
    ).rejects.toThrow(
      `[invoke] ${matterControlErrorMessages.MISSING_COMMAND_ID}`
    );
  });

  test("throws UNSUPPORTED_OPERATION for invalid operation", async () => {
    ESPRMMatterBase.ESPMatterControlAdapter = {
      read: jest.fn(),
      write: jest.fn(),
      invoke: jest.fn(),
      subscribe: jest.fn(),
    };

    await expect(
      matterLocalControlHandler({} as never, {
        ...baseRequest,
        operation: "subscribe" as never,
      })
    ).rejects.toThrow(
      `[subscribe] ${matterControlErrorMessages.UNSUPPORTED_OPERATION}`
    );
  });

  test("throws adapter error message when success is false with error", async () => {
    ESPRMMatterBase.ESPMatterControlAdapter = {
      read: jest.fn().mockResolvedValue({
        success: false,
        error: "adapter read failed",
      }),
      write: jest.fn(),
      invoke: jest.fn(),
      subscribe: jest.fn(),
    };

    await expect(
      matterLocalControlHandler({} as never, {
        ...baseRequest,
        attributeId: 0,
      })
    ).rejects.toThrow("adapter read failed");
  });

  test("throws OPERATION_FAILED with operation name when success is false without error", async () => {
    ESPRMMatterBase.ESPMatterControlAdapter = {
      read: jest.fn().mockResolvedValue({ success: false }),
      write: jest.fn(),
      invoke: jest.fn(),
      subscribe: jest.fn(),
    };

    await expect(
      matterLocalControlHandler({} as never, {
        ...baseRequest,
        attributeId: 0,
      })
    ).rejects.toThrow(
      `[read] ${matterControlErrorMessages.OPERATION_FAILED}`
    );
  });

  test("write returns failure ESPAPIResponse from adapter result values", async () => {
    ESPRMMatterBase.ESPMatterControlAdapter = {
      read: jest.fn(),
      write: jest.fn().mockResolvedValue({
        success: false,
        error: "adapter write failed",
      }),
      invoke: jest.fn(),
      subscribe: jest.fn(),
    };

    const result = await matterLocalControlHandler({} as never, {
      ...baseRequest,
      operation: "write",
      attributeId: 0,
      value: true,
    });

    expect(result).toEqual({
      status: MatterStatusTypes.FAILED,
      description: "adapter write failed",
    });
  });

  test("invoke returns OPERATION_FAILED description when success is false without error", async () => {
    ESPRMMatterBase.ESPMatterControlAdapter = {
      read: jest.fn(),
      write: jest.fn(),
      invoke: jest.fn().mockResolvedValue({ success: false }),
      subscribe: jest.fn(),
    };

    const result = await matterLocalControlHandler({} as never, {
      ...baseRequest,
      operation: "invoke",
      commandId: 1,
    });

    expect(result).toEqual({
      status: MatterStatusTypes.FAILED,
      description: `[invoke] ${matterControlErrorMessages.OPERATION_FAILED}`,
    });
  });

  test("throws MISSING_MATTER_NODE_ID when the node has no Matter node id", async () => {
    const invoke = jest.fn();
    ESPRMMatterBase.ESPMatterControlAdapter = {
      read: jest.fn(),
      write: jest.fn(),
      invoke,
      subscribe: jest.fn(),
    };

    await expect(
      matterLocalControlHandler({} as never, {
        ...baseRequest,
        operation: "invoke",
        matterNodeId: undefined as unknown as string,
        commandId: 1,
      })
    ).rejects.toThrow(matterControlErrorMessages.MISSING_MATTER_NODE_ID);
    expect(invoke).not.toHaveBeenCalled();
  });
});

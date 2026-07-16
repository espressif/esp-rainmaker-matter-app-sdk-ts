/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMAuth } from "@espressif/rainmaker-base-sdk";
import { matterControllerControlHandler } from "../../src/services/ESPMatterTransport/matterControllerControlHandler";
import {
  ESPMatterTransportMode,
  MatterControllerCmdIds,
} from "../../src/utils/constants";
import { matterControlErrorMessages } from "../../src/utils/error/errorMessages";
import type { MatterControlRequest } from "../../src/types/io/input";

jest.mock("@espressif/rainmaker-base-sdk", () => {
  const actual = jest.requireActual("@espressif/rainmaker-base-sdk");
  return {
    ...actual,
    ESPRMAuth: jest.fn(),
  };
});

describe("[Unit Test]: Matter controller handler", () => {
  const matterNodeId = "676FAF22D3151705";
  const controllerNodeId = "99Skm2t5sGMui2fLATZ4i2";
  const requestId = "req-123";

  const baseRequest: MatterControlRequest = {
    operation: "read",
    matterNodeId,
    endpointId: 1,
    clusterId: 6,
    transportMode: ESPMatterTransportMode.matter_controller,
    transportMetadata: { controllerNodeId },
  };

  let createCmdRespRequest: jest.Mock;
  let getCmdRespRequestById: jest.Mock;

  beforeEach(() => {
    createCmdRespRequest = jest.fn().mockResolvedValue({ requestId });
    getCmdRespRequestById = jest.fn();
    (ESPRMAuth as unknown as jest.Mock).mockImplementation(() => ({
      getLoggedInUser: jest.fn().mockResolvedValue({
        createCmdRespRequest,
        getCmdRespRequestById,
      }),
    }));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test("read sends attribute_paths and returns matching attribute_value", async () => {
    getCmdRespRequestById.mockResolvedValue([
      {
        status: "success",
        responseData: {
          matter_node_id: "0x676FAF22D3151705",
          status: "success",
          read_results: [
            {
              endpoint_id: "1",
              cluster_id: "0x00000006",
              attribute_id: "0x00000000",
              attribute_value: true,
            },
          ],
        },
      },
    ]);

    const result = await matterControllerControlHandler({} as never, {
      ...baseRequest,
      attributeId: 0,
    });

    expect(createCmdRespRequest).toHaveBeenCalledWith({
      nodeIds: [controllerNodeId],
      cmdId: MatterControllerCmdIds.READ,
      data: {
        matter_node_id: "0x676FAF22D3151705",
        attribute_paths: [
          {
            endpoint_id: "0x1",
            cluster_id: "0x6",
            attribute_id: "0x0",
          },
        ],
      },
      timeoutSeconds: 60,
    });
    expect(getCmdRespRequestById).toHaveBeenCalledWith(
      requestId,
      controllerNodeId
    );
    expect(result).toEqual({ value: true });
  });

  test("write sends objects payload and succeeds on responses success", async () => {
    getCmdRespRequestById.mockResolvedValue([
      {
        status: "success",
        responseData: {
          responses: [
            {
              matter_endpoint_id: "0x1",
              matter_node_id: "0x676FAF22D3151705",
              status: "success",
            },
          ],
        },
      },
    ]);

    const result = await matterControllerControlHandler({} as never, {
      ...baseRequest,
      operation: "write",
      attributeId: 0,
      value: false,
    });

    expect(createCmdRespRequest).toHaveBeenCalledWith({
      nodeIds: [controllerNodeId],
      cmdId: MatterControllerCmdIds.WRITE,
      data: {
        objects: [
          {
            matter_node_id: "0x676FAF22D3151705",
            matter_endpoint_id: "0x1",
          },
        ],
        request_payload: {
          cluster_id: "0x6",
          attribute_id: "0x0",
          attribute_value: { "0:Bool": false },
        },
      },
      timeoutSeconds: 60,
    });
    expect(result).toEqual({
      status: "success",
      description: expect.any(String),
    });
  });

  test("write wraps numeric value with attributeType as typed map", async () => {
    getCmdRespRequestById.mockResolvedValue([
      {
        status: "success",
        responseData: {
          responses: [{ status: "success" }],
        },
      },
    ]);

    await matterControllerControlHandler({} as never, {
      ...baseRequest,
      operation: "write",
      attributeId: 0x4001,
      value: 1,
      attributeType: "uint16",
    });

    expect(createCmdRespRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        cmdId: MatterControllerCmdIds.WRITE,
        data: expect.objectContaining({
          request_payload: {
            cluster_id: "0x6",
            attribute_id: "0x4001",
            attribute_value: { "0:U16": 1 },
          },
        }),
      })
    );
  });

  test("write passes through null attribute_value", async () => {
    getCmdRespRequestById.mockResolvedValue([
      {
        status: "success",
        responseData: {
          responses: [{ status: "success" }],
        },
      },
    ]);

    await matterControllerControlHandler({} as never, {
      ...baseRequest,
      operation: "write",
      attributeId: 0x4003,
      value: null,
      attributeType: "uint8",
    });

    expect(createCmdRespRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          request_payload: expect.objectContaining({
            attribute_value: null,
          }),
        }),
      })
    );
  });

  test("invoke OnOff includes empty command_fields", async () => {
    getCmdRespRequestById.mockResolvedValue([
      {
        status: "success",
        responseData: {
          responses: [
            {
              matter_endpoint_id: "0x1",
              matter_node_id: "0x676FAF22D3151705",
              status: "success",
            },
          ],
        },
      },
    ]);

    await matterControllerControlHandler({} as never, {
      ...baseRequest,
      operation: "invoke",
      commandId: 1,
      value: true,
    });

    expect(createCmdRespRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        cmdId: MatterControllerCmdIds.INVOKE,
        data: {
          objects: [
            {
              matter_node_id: "0x676FAF22D3151705",
              matter_endpoint_id: "0x1",
            },
          ],
          request_payload: {
            cluster_id: "0x6",
            command_id: "0x1",
            command_fields: {},
          },
        },
      })
    );
  });

  test("invoke passes wire-ready command_fields from resolver", async () => {
    getCmdRespRequestById.mockResolvedValue([
      {
        status: "success",
        responseData: {
          responses: [{ status: "success" }],
        },
      },
    ]);

    const command_fields = {
      "0:U8": 64,
      "1:U16": 0,
      "2:U8": 0,
      "3:U8": 0,
    };

    await matterControllerControlHandler({} as never, {
      ...baseRequest,
      operation: "invoke",
      clusterId: 8,
      commandId: 4,
      invokePayload: command_fields,
    });

    expect(createCmdRespRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          request_payload: {
            cluster_id: "0x8",
            command_id: "0x4",
            command_fields,
          },
        }),
      })
    );
  });

  test("invoke converts Structure TLV to wire-ready command_fields", async () => {
    getCmdRespRequestById.mockResolvedValue([
      {
        status: "success",
        responseData: {
          responses: [{ status: "success" }],
        },
      },
    ]);

    await matterControllerControlHandler({} as never, {
      ...baseRequest,
      operation: "invoke",
      clusterId: 8,
      commandId: 4,
      invokePayload: {
        type: "Structure",
        value: [
          { contextTag: 0, data: { type: "U8", value: 64 } },
          { contextTag: 1, data: { type: "U16", value: 0 } },
          { contextTag: 2, data: { type: "U8", value: 0 } },
          { contextTag: 3, data: { type: "U8", value: 0 } },
        ],
      },
    });

    expect(createCmdRespRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          request_payload: {
            cluster_id: "0x8",
            command_id: "0x4",
            command_fields: {
              "0:U8": 64,
              "1:U16": 0,
              "2:U8": 0,
              "3:U8": 0,
            },
          },
        }),
      })
    );
  });

  test("invoke normalizes UnsignedInteger Structure fields generically", async () => {
    getCmdRespRequestById.mockResolvedValue([
      {
        status: "success",
        responseData: {
          responses: [{ status: "success" }],
        },
      },
    ]);

    await matterControllerControlHandler({} as never, {
      ...baseRequest,
      operation: "invoke",
      clusterId: 0x300,
      commandId: 0,
      invokePayload: {
        type: "Structure",
        value: [
          { contextTag: 0, data: { type: "UnsignedInteger", value: 248 } },
          {
            contextTag: 1,
            data: { type: "UnsignedInteger", value: 0, length: 2 },
          },
          {
            contextTag: 2,
            data: { type: "UnsignedInteger", value: 0, length: 2 },
          },
          {
            contextTag: 3,
            data: { type: "UnsignedInteger", value: 0, length: 1 },
          },
          {
            contextTag: 4,
            data: { type: "UnsignedInteger", value: 0, length: 1 },
          },
        ],
      },
    });

    expect(createCmdRespRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          request_payload: {
            cluster_id: "0x300",
            command_id: "0x0",
            command_fields: {
              "0:U8": 248,
              "1:U16": 0,
              "2:U16": 0,
              "3:U8": 0,
              "4:U8": 0,
            },
          },
        }),
      })
    );
  });

  test("polls until success after in_progress", async () => {
    jest.useFakeTimers();
    getCmdRespRequestById
      .mockResolvedValueOnce([
        {
          status: "in_progress",
          responseData: null,
        },
      ])
      .mockResolvedValueOnce([
        {
          status: "success",
          responseData: {
            responses: [{ status: "success" }],
          },
        },
      ]);

    const promise = matterControllerControlHandler({} as never, {
      ...baseRequest,
      operation: "write",
      attributeId: 0,
      value: true,
    });

    await jest.advanceTimersByTimeAsync(500);
    await promise;

    expect(getCmdRespRequestById).toHaveBeenCalledTimes(2);
    jest.useRealTimers();
  });

  test("throws when write response status is not success", async () => {
    getCmdRespRequestById.mockResolvedValue([
      {
        status: "success",
        responseData: {
          responses: [{ status: "failure" }],
        },
      },
    ]);

    await expect(
      matterControllerControlHandler({} as never, {
        ...baseRequest,
        operation: "write",
        attributeId: 0,
        value: true,
      })
    ).rejects.toThrow(matterControlErrorMessages.CMD_RESP_OPERATION_FAILED);
  });

  test("throws MISSING_CONTROLLER_TRANSPORT when controllerNodeId is missing", async () => {
    await expect(
      matterControllerControlHandler({} as never, {
        ...baseRequest,
        attributeId: 0,
        transportMetadata: {},
      })
    ).rejects.toThrow(matterControlErrorMessages.MISSING_CONTROLLER_TRANSPORT);
  });

  test("throws MISSING_USER_SESSION when no logged-in user", async () => {
    (ESPRMAuth as unknown as jest.Mock).mockImplementation(() => ({
      getLoggedInUser: jest.fn().mockResolvedValue(null),
    }));

    await expect(
      matterControllerControlHandler({} as never, {
        ...baseRequest,
        attributeId: 0,
      })
    ).rejects.toThrow(matterControlErrorMessages.MISSING_USER_SESSION);
  });

  test("throws MISSING_ATTRIBUTE_ID on write without attributeId", async () => {
    await expect(
      matterControllerControlHandler({} as never, {
        ...baseRequest,
        operation: "write",
        value: true,
      })
    ).rejects.toThrow(matterControlErrorMessages.MISSING_ATTRIBUTE_ID);
  });

  test("throws MISSING_COMMAND_ID on invoke without commandId", async () => {
    await expect(
      matterControllerControlHandler({} as never, {
        ...baseRequest,
        operation: "invoke",
      })
    ).rejects.toThrow(matterControlErrorMessages.MISSING_COMMAND_ID);
  });

  test("throws UNSUPPORTED_OPERATION for invalid operation", async () => {
    await expect(
      matterControllerControlHandler({} as never, {
        ...baseRequest,
        operation: "subscribe" as never,
      })
    ).rejects.toThrow(matterControlErrorMessages.UNSUPPORTED_OPERATION);
  });
});

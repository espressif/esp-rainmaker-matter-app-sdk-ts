/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMService } from "@espressif/rainmaker-base-sdk";
import { ESPRMMatterNode } from "../../src/ESPRMMatterNode";
import { executeMatterControl } from "../../src/services/ESPMatterTransport";
import { nodeMatterOnOffDeviceNodeDetails } from "../fixtures/nodeMatterOnOffDevice";

import "../../src/methods/ESPRMService/GetParam";

jest.mock("../../src/services/ESPMatterTransport", () => ({
  ...jest.requireActual("../../src/services/ESPMatterTransport"),
  executeMatterControl: jest.fn(),
}));

const mockedExecuteMatterControl = executeMatterControl as jest.MockedFunction<
  typeof executeMatterControl
>;

describe("[Unit Test]: ESPRMService.getParam", () => {
  const matterNodeId = nodeMatterOnOffDeviceNodeDetails.matter_node_id as string;
  let matterNode: ESPRMMatterNode;

  beforeEach(() => {
    matterNode = ESPRMMatterNode.fromMatterMetaData(nodeMatterOnOffDeviceNodeDetails);
    mockedExecuteMatterControl.mockReset();
  });

  function createService(
    params: Record<string, unknown>[],
    node: ESPRMMatterNode = matterNode
  ) {
    const service = Object.create(ESPRMService.prototype) as ESPRMService & {
      params: Record<string, unknown>[];
      nodeRef: WeakRef<ESPRMMatterNode>;
    };
    service.params = params as never;
    service.nodeRef = new WeakRef(node);
    return service;
  }

  test("returns undefined when param type is not found", async () => {
    const service = createService([]);

    await expect(service.getParam("server:0x6")).resolves.toBeUndefined();
    expect(mockedExecuteMatterControl).not.toHaveBeenCalled();
  });

  test("returns param without live read when Matter metadata is incomplete", async () => {
    const param = {
      name: "OnOff",
      type: "server:0x6",
      value: false,
      clusterId: 6,
    };
    const service = createService([param]);

    const result = await service.getParam("server:0x6");

    expect(result).toBe(param);
    expect(mockedExecuteMatterControl).not.toHaveBeenCalled();
  });

  test("throws when node reference is no longer valid", async () => {
    const service = createService([
      {
        name: "OnOff",
        type: "server:0x6",
        value: false,
        clusterId: 6,
        endpointId: 1,
      },
    ]);
    service.nodeRef = { deref: () => undefined } as WeakRef<ESPRMMatterNode>;

    await expect(service.getParam("server:0x6")).rejects.toThrow(
      "Node reference is no longer valid. Refresh the device list."
    );
  });

  test("reads live value via transport delegate for Matter params", async () => {
    const param = {
      name: "OnOff",
      type: "server:0x6",
      value: false,
      clusterId: 6,
      endpointId: 1,
    };
    const service = createService([param]);
    mockedExecuteMatterControl.mockResolvedValue({ value: true });

    const result = await service.getParam("server:0x6");

    expect(mockedExecuteMatterControl).toHaveBeenCalledWith(matterNode, {
      operation: "read",
      matterNodeId,
      endpointId: 1,
      clusterId: 6,
      attributeId: 0,
    });
    expect(result).toBe(param);
    expect(result?.value).toBe(true);
  });
});

/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMMatterDeviceParam } from "../../src/ESPRMMatterDeviceParam";
import { ESPRMMatterNode } from "../../src/ESPRMMatterNode";
import { executeMatterControl } from "../../src/services/ESPMatterTransport";
import { nodeMatterOnOffDeviceNodeDetails } from "../fixtures/nodeMatterOnOffDevice";

import "../../src/methods/ESPRMMatterDeviceParam/GetValue";
import "../../src/methods/ESPRMMatterDeviceParam/SetValue";

jest.mock("../../src/services/ESPMatterTransport", () => ({
  ...jest.requireActual("../../src/services/ESPMatterTransport"),
  executeMatterControl: jest.fn(),
}));

const mockedExecuteMatterControl = executeMatterControl as jest.MockedFunction<
  typeof executeMatterControl
>;

describe("[Unit Test]: ESPRMMatterDeviceParam Matter control methods", () => {
  const matterNodeId = nodeMatterOnOffDeviceNodeDetails.matter_node_id as string;
  let matterNode: ESPRMMatterNode;

  beforeEach(() => {
    matterNode = ESPRMMatterNode.fromMatterMetaData(nodeMatterOnOffDeviceNodeDetails);
    mockedExecuteMatterControl.mockReset();
  });

  function createParam(
    overrides: Partial<ConstructorParameters<typeof ESPRMMatterDeviceParam>[0]> = {}
  ): ESPRMMatterDeviceParam {
    const data = {
      name: "OnOff",
      type: "server:0x6",
      deviceName: "0x1",
      properties: [] as string[],
      dataType: "bool",
      value: false,
      endpointId: 1,
      clusterId: 6,
      matterAttributeId: 0,
      ...overrides,
    } as ConstructorParameters<typeof ESPRMMatterDeviceParam>[0];

    return new ESPRMMatterDeviceParam(data, matterNode);
  }

  function createResolver(
    overrides: Partial<{
      decodeOptions: () => [];
      decodeValue: jest.Mock;
      encodeValue: jest.Mock;
    }> = {}
  ) {
    return {
      decodeOptions: jest.fn().mockReturnValue([]),
      decodeValue: jest.fn(),
      encodeValue: jest.fn(),
      ...overrides,
    };
  }

  describe("getValue", () => {
    test("reads via transport delegate and assigns decoded value", async () => {
      const resolver = createResolver({
        decodeValue: jest.fn().mockReturnValue("on"),
      });
      const param = createParam({ resolver, rawModes: { onOff: 1 } });
      mockedExecuteMatterControl.mockResolvedValue({ value: 1 });

      const result = await param.getValue();

      expect(mockedExecuteMatterControl).toHaveBeenCalledWith(matterNode, {
        operation: "read",
        matterNodeId,
        endpointId: 1,
        clusterId: 6,
        attributeId: 0,
      });
      expect(resolver.decodeValue).toHaveBeenCalledWith(1, { onOff: 1 });
      expect(param.value).toBe("on");
      expect(result).toBe(param);
    });

    test("uses raw read value when resolver is absent", async () => {
      const param = createParam({ resolver: undefined });
      mockedExecuteMatterControl.mockResolvedValue({ value: true });

      await param.getValue();

      expect(param.value).toBe(true);
    });
  });

  describe("setValue", () => {
    test("writes attribute via transport delegate", async () => {
      const param = createParam();
      const successResponse = {
        status: "success",
        description: "Matter cluster param set via Matter control adapter",
      };
      mockedExecuteMatterControl.mockResolvedValue(successResponse);

      const response = await param.setValue(true);

      expect(mockedExecuteMatterControl).toHaveBeenCalledWith(matterNode, {
        operation: "write",
        matterNodeId,
        endpointId: 1,
        clusterId: 6,
        attributeId: 0,
        commandId: undefined,
        value: true,
        invokePayload: undefined,
        attributeType: "bool",
      });
      expect(param.value).toBe(true);
      expect(response).toEqual(successResponse);
    });

    test("invokes command via transport delegate", async () => {
      const param = createParam({
        matterAttributeId: undefined,
        writeAsCommand: true,
        matterCommandId: 2,
      });
      mockedExecuteMatterControl.mockResolvedValue({
        status: "success",
        description: "Matter cluster param set via Matter control adapter",
      });

      await param.setValue("toggle");

      expect(mockedExecuteMatterControl).toHaveBeenCalledWith(matterNode, {
        operation: "invoke",
        matterNodeId,
        endpointId: 1,
        clusterId: 6,
        attributeId: undefined,
        commandId: 2,
        value: "toggle",
        invokePayload: undefined,
        attributeType: undefined,
      });
    });

    test("passes invokePayload when encoded value is an object", async () => {
      const encodedPayload = { onOff: true };
      const resolver = createResolver({
        encodeValue: jest.fn().mockReturnValue(encodedPayload),
      });
      const param = createParam({
        resolver,
        rawModes: { onOff: 1 },
        writeAsCommand: true,
        matterCommandId: 1,
      });
      mockedExecuteMatterControl.mockResolvedValue({
        status: "success",
        description: "Matter cluster param set via Matter control adapter",
      });

      await param.setValue("on");

      expect(resolver.encodeValue).toHaveBeenCalledWith("on", { onOff: 1 });
      expect(mockedExecuteMatterControl).toHaveBeenCalledWith(
        matterNode,
        expect.objectContaining({
          operation: "invoke",
          commandId: 1,
          value: encodedPayload,
          invokePayload: encodedPayload,
        })
      );
    });

    test("forwards invoke without command id to transport for validation", async () => {
      const param = createParam({
        matterAttributeId: undefined,
        writeAsCommand: true,
      });
      mockedExecuteMatterControl.mockResolvedValue({
        status: "success",
        description: "Matter cluster param set via Matter control adapter",
      });

      await param.setValue("toggle");

      expect(mockedExecuteMatterControl).toHaveBeenCalledWith(matterNode, {
        operation: "invoke",
        matterNodeId,
        endpointId: 1,
        clusterId: 6,
        attributeId: undefined,
        commandId: undefined,
        value: "toggle",
        invokePayload: undefined,
        attributeType: undefined,
      });
    });
  });
});

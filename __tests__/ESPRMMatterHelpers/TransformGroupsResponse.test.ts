/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMFabric } from "../../src/ESPRMFabric";
import { ESPRMMatterNode } from "../../src/ESPRMMatterNode";
import {
  toFabricInstance,
  transformFabrics,
} from "../../src/services/ESPRMMatterHelpers/TransformGroupsResponse";
import { ESPRMMatterDevice } from "../../src/ESPRMMatterDevice";
import { ESPRMMatterDeviceParam } from "../../src/ESPRMMatterDeviceParam";
import { isMatterClusterParamType, isMatterEndpointType } from "../../src/utils/constants";
import {
  MATTER_ACCESSORY_NODE_ID,
  MATTER_FABRIC_GROUP_ID,
  MATTER_FABRIC_ID,
  matterFabricGroupResponse,
} from "../fixtures/matterFabricGroupResponse";
import { findDevice, findMatterParam } from "./transformGroupsResponse.helpers";

import "../../src/ESPRMMatterNode";

describe("[Unit Test]: TransformGroupsResponse — Matter fabrics", () => {
  const rawGroup = matterFabricGroupResponse.groups[0] as Record<string, unknown>;

  test("transforms fabric group payload", () => {
    const transformed = transformFabrics(
      matterFabricGroupResponse.groups as Record<string, unknown>[]
    );

    expect(transformed).toHaveLength(1);
    expect(transformed[0].isMatter).toBe(true);
    expect(transformed[0].id).toBe(MATTER_FABRIC_GROUP_ID);
    expect(transformed[0].fabricId).toBe(MATTER_FABRIC_ID);
    expect(transformed[0].nodeDetails).toHaveLength(1);
    expect(transformed[0].nodeDetails![0].id).toBe(MATTER_ACCESSORY_NODE_ID);
  });

  test("creates ESPRMFabric with ESPRMMatterNode and matter endpoint devices", () => {
    const transformed = transformFabrics([rawGroup])[0];
    const fabric = toFabricInstance(rawGroup, transformed);

    expect(fabric).toBeInstanceOf(ESPRMFabric);
    expect(fabric.isMatter).toBe(true);
    expect(fabric.nodeDetails).toHaveLength(1);

    const matterNode = fabric.nodeDetails![0];
    expect(matterNode).toBeInstanceOf(ESPRMMatterNode);
    expect(matterNode.id).toBe(MATTER_ACCESSORY_NODE_ID);
    expect((matterNode as ESPRMMatterNode).matterNodeId).toBe("064E38478154D66B");

    const endpoint1 = findDevice(matterNode, "0x1");
    expect(isMatterEndpointType(endpoint1?.type ?? "")).toBe(true);
    expect(endpoint1?.type).toBe("0x1");
    expect(endpoint1?.params?.map((param) => param.type).sort()).toEqual([
      "server:0x1d",
      "server:0x3",
      "server:0x4",
      "server:0x6",
      "server:0x62",
    ]);
  });

  test("attaches Matter cluster metadata to params", () => {
    const transformed = transformFabrics([rawGroup])[0];
    const fabric = toFabricInstance(rawGroup, transformed);
    const matterNode = fabric.nodeDetails![0] as ESPRMMatterNode;
    const onOffParam = findMatterParam(
      findDevice(matterNode, "0x1") as ESPRMMatterDevice,
      "server:0x6"
    );

    expect(isMatterClusterParamType(onOffParam?.type ?? "")).toBe(true);
    expect(onOffParam?.type).toBe("server:0x6");
    expect(onOffParam?.clusterId).toBe(6);
    expect(onOffParam?.clusterType).toBe("server");
    expect(onOffParam?.endpointId).toBe(1);
    expect(onOffParam).toBeInstanceOf(ESPRMMatterDeviceParam);
  });

  test("matter endpoints are ESPRMMatterDevice instances", () => {
    const transformed = transformFabrics([rawGroup])[0];
    const fabric = toFabricInstance(rawGroup, transformed);
    const matterNode = fabric.nodeDetails![0] as ESPRMMatterNode;
    const endpoint = findDevice(matterNode, "0x1")!;

    expect(isMatterEndpointType(endpoint.type)).toBe(true);
    expect(endpoint).toBeInstanceOf(ESPRMMatterDevice);
  });

  test("getPrimaryParam is undefined when no primary param is mapped", () => {
    const transformed = transformFabrics([rawGroup])[0];
    const fabric = toFabricInstance(rawGroup, transformed);
    const matterNode = fabric.nodeDetails![0] as ESPRMMatterNode;
    const endpoint = findDevice(matterNode, "0x1") as ESPRMMatterDevice;

    expect(endpoint.getPrimaryParam()).toBeUndefined();
  });
});

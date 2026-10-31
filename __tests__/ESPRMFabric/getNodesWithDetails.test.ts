/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMAPIManager, ESPRMNode } from "@espressif/rainmaker-base-sdk";
import { ESPRMFabric } from "../../src/ESPRMFabric";
import { ESPRMMatterNode } from "../../src/ESPRMMatterNode";
import "../../src/methods/ESPRMFabric/GetNodesWithDetails";
import {
  MATTER_ACCESSORY_NODE_ID,
  MATTER_FABRIC_GROUP_ID,
  matterFabricGroupResponse,
} from "../fixtures/matterFabricGroupResponse";
import { lightNodeDetails } from "../fixtures/rainmakerAllParamGroupResponse";

describe("[Unit Test]: ESPRMFabric - getNodesWithDetails()", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("returns ESPRMMatterNode instances for Matter fabrics", async () => {
    jest.spyOn(ESPRMAPIManager, "authorizeRequest").mockResolvedValue(
      matterFabricGroupResponse
    );

    const fabric = new ESPRMFabric({
      id: MATTER_FABRIC_GROUP_ID,
      name: "Home",
      isMatter: true,
    });

    const nodes = await fabric.getNodesWithDetails();

    expect(ESPRMAPIManager.authorizeRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        params: {
          group_id: MATTER_FABRIC_GROUP_ID,
          node_details: true,
        },
      })
    );
    expect(nodes).toHaveLength(1);
    expect(nodes[0]).toBeInstanceOf(ESPRMMatterNode);
    expect(nodes[0].id).toBe(MATTER_ACCESSORY_NODE_ID);
    expect((nodes[0] as ESPRMMatterNode).matterNodeId).toBe("064E38478154D66B");
  });

  test("keeps the cloud Matter node id on a RainMaker plus Matter node", async () => {
    jest.spyOn(ESPRMAPIManager, "authorizeRequest").mockResolvedValue({
      groups: [
        {
          group_id: MATTER_FABRIC_GROUP_ID,
          group_name: "Home",
          is_matter: true,
          node_details: [
            {
              ...lightNodeDetails,
              is_matter: true,
              node_type: "rainmaker_matter",
              matter_node_id: "1A2B3C4D5E6F7081",
            },
            lightNodeDetails,
          ],
        },
      ],
    });

    const fabric = new ESPRMFabric({
      id: MATTER_FABRIC_GROUP_ID,
      name: "Home",
      isMatter: true,
    });

    const [hybrid, plain] = (await fabric.getNodesWithDetails()) as (ESPRMNode & {
      matterNodeId?: string;
    })[];

    expect(hybrid).toBeInstanceOf(ESPRMNode);
    expect(hybrid).not.toBeInstanceOf(ESPRMMatterNode);
    expect(hybrid.matterNodeId).toBe("1A2B3C4D5E6F7081");
    expect({ ...hybrid }.matterNodeId).toBe("1A2B3C4D5E6F7081");
    expect(hybrid.nodeConfig?.devices.map((device) => device.name)).toEqual(
      plain.nodeConfig?.devices.map((device) => device.name)
    );
    expect(plain.matterNodeId).toBeUndefined();
  });

  test("returns empty array when fabric has no node_details", async () => {
    jest.spyOn(ESPRMAPIManager, "authorizeRequest").mockResolvedValue({
      groups: [{ group_id: MATTER_FABRIC_GROUP_ID, group_name: "Empty" }],
    });

    const fabric = new ESPRMFabric({
      id: MATTER_FABRIC_GROUP_ID,
      name: "Empty",
      isMatter: true,
    });

    await expect(fabric.getNodesWithDetails()).resolves.toEqual([]);
  });
});

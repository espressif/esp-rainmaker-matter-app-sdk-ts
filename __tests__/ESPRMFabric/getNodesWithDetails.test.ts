/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMAPIManager } from "@espressif/rainmaker-base-sdk";
import { ESPRMFabric } from "../../src/ESPRMFabric";
import { ESPRMMatterNode } from "../../src/ESPRMMatterNode";
import "../../src/methods/ESPRMFabric/GetNodesWithDetails";
import {
  MATTER_ACCESSORY_NODE_ID,
  MATTER_FABRIC_GROUP_ID,
  matterFabricGroupResponse,
} from "../fixtures/matterFabricGroupResponse";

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

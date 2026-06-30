/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  APIEndpoints,
  ESPRMAPIManager,
  HTTPMethods,
  ESPRMNode,
} from "@espressif/rainmaker-base-sdk";
import { ESPRMFabric } from "../../ESPRMFabric";
import { ESPRMMatterNode } from "../../ESPRMMatterNode";
import { transformGroupNodes } from "../../services/ESPRMMatterHelpers/TransformMatterNodeDetails";
import { registerMatterNodes } from "../../services/ESPRMMatterHelpers/MatterNodeRegistry";

declare module "../../ESPRMFabric" {
  interface ESPRMFabric {
    /**
     * Retrieves nodes for this fabric with full details.
     * Pure Matter nodes return {@link ESPRMMatterNode}; RainMaker nodes return {@link ESPRMNode}.
     */
    getNodesWithDetails(): Promise<(ESPRMNode | ESPRMMatterNode)[]>;
  }
}

ESPRMFabric.prototype.getNodesWithDetails = async function (): Promise<
  (ESPRMNode | ESPRMMatterNode)[]
> {
  const response = await ESPRMAPIManager.authorizeRequest({
    url: APIEndpoints.USER_GROUP,
    method: HTTPMethods.GET,
    params: {
      group_id: this.id,
      node_details: true,
    },
  });

  const rawGroup = response.groups?.[0] as Record<string, unknown> | undefined;
  const nodeDetails = rawGroup?.node_details as
    | Record<string, unknown>[]
    | undefined;

  const nodes = transformGroupNodes(nodeDetails ?? [], this.id);
  if (!nodes.length) {
    return [];
  }

  registerMatterNodes(nodes);
  return nodes;
};

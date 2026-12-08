/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  ESPRMUser,
  ESPRMAPIManager,
  APIEndpoints,
  HTTPMethods,
  ESPRMNode,
  transformNodesResponse,
} from "@espressif/rainmaker-base-sdk";
import { ESPRMMatterNode } from "../../ESPRMMatterNode";
import { isMatterNode } from "../../utils/matterNodeUtils";
import { registerMatterNode } from "../../services/ESPRMMatterHelpers/MatterNodeRegistry";

declare module "@espressif/rainmaker-base-sdk/ESPRMUser" {
  interface ESPRMUser {
    /**
     * Fetches node details and returns {@link ESPRMMatterNode} for Matter nodes
     * or {@link ESPRMNode} for RainMaker nodes.
     */
    getNodeDetails(nodeId: string): Promise<ESPRMNode | ESPRMMatterNode>;
  }
}

ESPRMUser.prototype.getNodeDetails = async function (
  nodeId: string
): Promise<ESPRMNode | ESPRMMatterNode> {
  const requestConfig = {
    url: APIEndpoints.USER_NODE,
    method: HTTPMethods.GET,
    params: { node_id: nodeId },
  };

  const response = await ESPRMAPIManager.authorizeRequest(requestConfig);
  const nodeDetails =
    response?.node_details?.[0] ??
    response?.nodes?.[0] ??
    response;

  if (isMatterNode(nodeDetails)) {
    const node = ESPRMMatterNode.fromMatterMetaData(nodeDetails);
    registerMatterNode(node);
    return node;
  }

  const list = transformNodesResponse(response, true);
  return new ESPRMNode(list[0]);
};

/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  APIEndpoints,
  ESPRMAPIManager,
  HTTPMethods,
} from "@espressif/rainmaker-base-sdk";
import { ESPRMFabric } from "../../ESPRMFabric";
import { ESPRMMatterNode } from "../../ESPRMMatterNode";

/** getMatterNodes: full node details + subscriptionsOrder; unlike getRMMatterNodeList (ID pairs only). */
declare module "../../ESPRMFabric" {
  interface ESPRMFabric {
    getMatterNodes(): Promise<ESPRMMatterNode[]>;
  }
}

ESPRMFabric.prototype.getMatterNodes = async function (): Promise<
  ESPRMMatterNode[]
> {
  const requestData = {
    group_id: this.id,
    node_details: true,
  };

  const requestConfig = {
    url: APIEndpoints.USER_GROUP,
    method: HTTPMethods.GET,
    params: requestData,
  };

  const responseData = await ESPRMAPIManager.authorizeRequest(requestConfig);

  const nodeDetails: Record<string, any>[] =
    responseData.groups?.[0]?.node_details || [];
  const matterNodes: ESPRMMatterNode[] = nodeDetails
    .filter(
      (node: Record<string, any>) =>
        node.is_matter || node.metadata?.Matter !== undefined
    )
    .map((node: Record<string, any>) => {
      const matterNode = ESPRMMatterNode.fromAPIResponse({
        id: node.id,
        node_id: node.id,
        node_type: node.node_type,
        is_matter: node.is_matter,
        role: node.role,
        primary: node.primary,
        status: node.status,
        metadata: node.metadata,
        config: node.config,
        mapping_timestamp: node.mapping_timestamp,
      });
      if (node.matter_node_id) matterNode.matterNodeId = node.matter_node_id;
      return matterNode;
    });

  return matterNodes;
};

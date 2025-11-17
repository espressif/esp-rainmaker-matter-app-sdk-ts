/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  APIEndpoints,
  ESPRMAPIManager,
  HTTPMethods,
} from "@espressif/rainmaker-base-sdk";
import { ESPRMFabric } from "../../ESPRMFabric";
import { ESPRMMatterNodeIdPair } from "../../types/matter";

/**
 * Augments the ESPRMFabric class with the `getRMMatterNodeList` method to retrieve Matter node details.
 * This module extension adds the ability to fetch the mapping between Rainmaker node IDs and Matter node IDs
 * for all nodes within a specific Matter fabric.
 */
declare module "../../ESPRMFabric" {
  interface ESPRMFabric {
    /**
     * Retrieves Matter node details for this fabric, including the mapping between Rainmaker node IDs
     * and Matter node IDs. This method fetches all Matter-enabled nodes within the fabric and returns
     * their corresponding ID pairs for integration purposes.
     *
     * @returns A promise that resolves to an array of node ID pairs containing both Rainmaker and Matter node IDs
     * @throws Error if the fabric is not found, is not a Matter fabric, or API request fails
     */
    getRMMatterNodeList(): Promise<ESPRMMatterNodeIdPair[]>;
  }
}

ESPRMFabric.prototype.getRMMatterNodeList = async function (): Promise<
  ESPRMMatterNodeIdPair[]
> {
  const requestData = {
    group_id: this.id,
    matter_node_list: true,
  };

  const requestConfig = {
    url: APIEndpoints.USER_GROUP,
    method: HTTPMethods.GET,
    params: requestData,
  };

  const responseData = await ESPRMAPIManager.authorizeRequest(requestConfig);

  // Extract node_details from the response and transform to ESPRMMatterNodeIdPair format
  const nodeDetails = responseData.groups[0]["node_details"] || [];
  const matterNodePairs: ESPRMMatterNodeIdPair[] = nodeDetails.map(
    (node: any) => ({
      nodeId: node.id, // Rainmaker node ID
      matterNodeId: node.matter_node_id, // Corresponding Matter node ID
    })
  );

  return matterNodePairs;
};

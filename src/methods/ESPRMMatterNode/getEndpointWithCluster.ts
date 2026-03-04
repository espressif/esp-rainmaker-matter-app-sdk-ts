/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMMatterNode } from "../../ESPRMMatterNode";
import { ESPRMMatterClusterId } from "../../types/matterNode";

/**
 * Augments the ESPRMMatterNode class with the `getEndpointWithCluster` method.
 */
declare module "../../ESPRMMatterNode" {
  interface ESPRMMatterNode {
    /**
     * Gets the endpoint ID that supports a specific cluster.
     * Returns undefined if no endpoint supports the cluster.
     *
     * @param clusterId - The cluster ID to find.
     * @returns The endpoint ID or undefined.
     */
    getEndpointWithCluster(
      clusterId: ESPRMMatterClusterId | number
    ): number | undefined;
  }
}

ESPRMMatterNode.prototype.getEndpointWithCluster = function (
  clusterId: ESPRMMatterClusterId | number
): number | undefined {
  const endpoint = this.endpoints.find((ep) =>
    ep.serverClusters.includes(clusterId)
  );
  return endpoint?.endpointId;
};

/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMMatterNode } from "../../ESPRMMatterNode";
import { ESPRMMatterClusterId } from "../../types/matterNode";

/**
 * Augments the ESPRMMatterNode class with the `hasCluster` method.
 */
declare module "../../ESPRMMatterNode" {
  interface ESPRMMatterNode {
    /**
     * Checks if a specific cluster is available on an endpoint.
     *
     * @param endpointId - The endpoint ID to check.
     * @param clusterId - The cluster ID to look for.
     * @param clusterType - Whether to check server or client clusters.
     * @returns True if the cluster is available.
     */
    hasCluster(
      endpointId: number,
      clusterId: ESPRMMatterClusterId | number,
      clusterType?: "server" | "client"
    ): boolean;
  }
}

ESPRMMatterNode.prototype.hasCluster = function (
  endpointId: number,
  clusterId: ESPRMMatterClusterId | number,
  clusterType: "server" | "client" = "server"
): boolean {
  const clusters =
    clusterType === "server"
      ? this.getServerClusters(endpointId)
      : this.getClientClusters(endpointId);
  return clusters.includes(clusterId);
};

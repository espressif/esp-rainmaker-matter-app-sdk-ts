/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMMatterNode } from "../../ESPRMMatterNode";

/**
 * Augments the ESPRMMatterNode class with the `getClientClusters` method.
 */
declare module "../../ESPRMMatterNode" {
  interface ESPRMMatterNode {
    /**
     * Gets client cluster IDs exposed by this node.
     *
     * When `endpointId` is omitted, returns a sorted, de-duplicated list of all
     * client cluster IDs across every endpoint. When `endpointId` is provided, returns
     * only the client clusters on that endpoint (empty array if the endpoint is unknown).
     *
     * @param endpointId - Optional endpoint ID (`0` is root, `1+` are application endpoints).
     * @returns Sorted array of client cluster IDs.
     *
     * @example
     * ```typescript
     * const node = ESPRMMatterNode.fromMatterMetaData(nodeDetails);
     *
     * // All client clusters across endpoints
     * const allClientClusters = await node.getClientClusters();
     *
     * // Client clusters bound to endpoint 0 (root)
     * const rootClientClusters = await node.getClientClusters(0);
     * ```
     */
    getClientClusters(endpointId?: number): Promise<number[]>;
  }
}

ESPRMMatterNode.prototype.getClientClusters = async function (
  endpointId?: number
): Promise<number[]> {
  if (endpointId !== undefined) {
    const endpoint = this.endpoints.find((ep) => ep.endpointId === endpointId);
    return endpoint?.clientClusters ?? [];
  }

  const clusterIds = new Set<number>();
  for (const endpoint of this.endpoints) {
    for (const clusterId of endpoint.clientClusters) {
      clusterIds.add(clusterId);
    }
  }

  return [...clusterIds].sort((left, right) => left - right);
};

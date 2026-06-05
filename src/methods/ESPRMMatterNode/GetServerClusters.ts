/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMMatterNode } from "../../ESPRMMatterNode";

/**
 * Augments the ESPRMMatterNode class with the `getServerClusters` method.
 */
declare module "../../ESPRMMatterNode" {
  interface ESPRMMatterNode {
    /**
     * Gets server cluster IDs exposed by this node.
     *
     * When `endpointId` is omitted, returns a sorted, de-duplicated list of all
     * server cluster IDs across every endpoint. When `endpointId` is provided, returns
     * only the server clusters on that endpoint (empty array if the endpoint is unknown).
     *
     * @param endpointId - Optional endpoint ID (`0` is root, `1+` are application endpoints).
     * @returns Sorted array of server cluster IDs.
     *
     * @example
     * ```typescript
     * const node = ESPRMMatterNode.fromMatterMetaData(nodeDetails);
     *
     * // All server clusters across endpoints (e.g. OnOff, BasicInformation, Descriptor)
     * const allClusters = await node.getServerClusters();
     *
     * // Clusters on application endpoint 1 only
     * const endpoint1Clusters = await node.getServerClusters(1);
     * ```
     */
    getServerClusters(endpointId?: number): Promise<number[]>;
  }
}

ESPRMMatterNode.prototype.getServerClusters = async function (
  endpointId?: number
): Promise<number[]> {
  if (endpointId !== undefined) {
    const endpoint = this.endpoints.find((ep) => ep.endpointId === endpointId);
    return endpoint?.serverClusters ?? [];
  }

  const clusterIds = new Set<number>();
  for (const endpoint of this.endpoints) {
    for (const clusterId of endpoint.serverClusters) {
      clusterIds.add(clusterId);
    }
  }

  return [...clusterIds].sort((left, right) => left - right);
};

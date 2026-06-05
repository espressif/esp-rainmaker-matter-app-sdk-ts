/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMMatterNode } from "../../ESPRMMatterNode";

type MatterClusterSide = "server" | "client";

/**
 * Augments the ESPRMMatterNode class with the `hasCluster` method.
 */
declare module "../../ESPRMMatterNode" {
  interface ESPRMMatterNode {
    /**
     * Checks whether any endpoint exposes the given cluster.
     *
     * By default, searches server clusters. Pass `"client"` as the second argument to
     * search client clusters instead.
     *
     * @param clusterId - Cluster ID to look for.
     * @param clusterType - `"server"` (default) or `"client"`.
     * @returns `true` if at least one endpoint exposes the cluster.
     *
     * @example
     * ```typescript
     * import { ESPRMMatterNode } from "@espressif/rainmaker-matter-sdk";
     *
     * const node = ESPRMMatterNode.fromMatterMetaData(nodeDetails);
     *
     * const supportsOnOff = await node.hasCluster(6);
     * // supportsOnOff === true
     * ```
     */
    hasCluster(
      clusterId: number,
      clusterType?: MatterClusterSide
    ): Promise<boolean>;

    /**
     * Checks whether a specific endpoint exposes the given cluster.
     *
     * @param endpointId - Endpoint ID to inspect (`0` is root, `1+` are application endpoints).
     * @param clusterId - Cluster ID to look for.
     * @param clusterType - `"server"` (default) or `"client"`.
     * @returns `true` if the endpoint exposes the cluster.
     *
     * @example
     * ```typescript
     * import { ESPRMMatterNode } from "@espressif/rainmaker-matter-sdk";
     *
     * const node = ESPRMMatterNode.fromMatterMetaData(nodeDetails);
     *
     * const onOffOnEp1 = await node.hasCluster(1, 6);
     * const onOffOnEp0 = await node.hasCluster(0, 6);
     * // onOffOnEp1 === true, onOffOnEp0 === false
     * ```
     */
    hasCluster(
      endpointId: number,
      clusterId: number,
      clusterType?: MatterClusterSide
    ): Promise<boolean>;
  }
}

ESPRMMatterNode.prototype.hasCluster = async function (
  clusterIdOrEndpointId: number,
  clusterIdOrClusterType?: number | MatterClusterSide,
  clusterType: MatterClusterSide = "server"
): Promise<boolean> {
  if (typeof clusterIdOrClusterType === "number") {
    const endpointId = clusterIdOrEndpointId;
    const clusterId = clusterIdOrClusterType;
    const side =
      typeof arguments[2] === "string"
        ? (arguments[2] as MatterClusterSide)
        : clusterType;

    const clusters =
      side === "server"
        ? await this.getServerClusters(endpointId)
        : await this.getClientClusters(endpointId);

    return clusters.includes(clusterId);
  }

  const clusterId = clusterIdOrEndpointId;
  const side =
    typeof clusterIdOrClusterType === "string"
      ? clusterIdOrClusterType
      : clusterType;

  return this.endpoints.some((endpoint) => {
    const clusters =
      side === "server" ? endpoint.serverClusters : endpoint.clientClusters;
    return clusters.includes(clusterId);
  });
};

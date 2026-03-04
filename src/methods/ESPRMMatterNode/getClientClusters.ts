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
     * Gets the client clusters available on a specific endpoint.
     *
     * @param endpointId - The endpoint ID to query.
     * @returns Array of client cluster IDs.
     */
    getClientClusters(endpointId: number): number[];
  }
}

ESPRMMatterNode.prototype.getClientClusters = function (
  endpointId: number
): number[] {
  const endpoint = this.endpoints.find((ep) => ep.endpointId === endpointId);
  return endpoint?.clientClusters ?? [];
};

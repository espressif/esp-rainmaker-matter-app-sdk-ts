/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMMatterMetadataInterface } from "./api";
import { ESPRMMatterNodeType } from "../../utils/constants";

/**
 * Parsed summary of a Matter endpoint and its cluster layout.
 *
 * Built from `metadata.Matter.endpoints` when an {@link ESPRMMatterNode} is created.
 * Endpoint `0` is the root node; endpoints `1+` are application endpoints (lights, plugs, etc.).
 *
 * @example
 * ```typescript
 * const node = ESPRMMatterNode.fromMatterMetaData(nodeDetails);
 *
 * for (const endpoint of node.endpoints) {
 *   console.log(endpoint.endpointId, endpoint.serverClusters);
 * }
 * ```
 */
interface ESPRMMatterEndpointInterface {
  /** The endpoint ID (`0` is root, `1+` are application endpoints). */
  endpointId: number;

  /** Server cluster IDs available on this endpoint. */
  serverClusters: number[];

  /** Client cluster IDs available on this endpoint. */
  clientClusters: number[];

  /** The primary device type of this endpoint (typically set on endpoint `1`). */
  deviceType?: number;
}

/**
 * Interface for ESPRMMatterNode class.
 * Extends basic node properties with Matter-specific data.
 */
interface ESPRMMatterNodeInterface {
  /** RainMaker node ID (cloud identifier). */
  id: string;

  /** Matter Node ID (64-bit hex string, used for local control). */
  matterNodeId?: string;

  /** Fabric ID this node belongs to. */
  fabricId?: string;

  /** Always {@link ESPRMMatterNodeType.pureMatter} for {@link ESPRMMatterNode}. */
  nodeType: ESPRMMatterNodeType;

  /** Device name from Matter Basic Information cluster. */
  matterDeviceName?: string;

  /** Matter device type ID. */
  matterDeviceType?: number;

  /** Whether the node is connected to cloud. */
  isConnected: boolean;

  /** Whether the node is reachable locally via Matter. */
  isLocallyReachable: boolean;

  /** List of Matter endpoints. */
  endpoints: ESPRMMatterEndpointInterface[];

  /** Raw Matter metadata from API. */
  matterMetadata?: ESPRMMatterMetadataInterface;

  /** Role of the user for this node. */
  role?: string;

  /** Whether this is the primary user. */
  isPrimaryUser?: boolean;
}

export {
  ESPRMMatterNodeType,
  ESPRMMatterEndpointInterface,
  ESPRMMatterNodeInterface,
};

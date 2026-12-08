/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMNodeConfigInterface } from "@espressif/rainmaker-base-sdk";

/**
 * Interface representing Matter-specific metadata from the API response.
 * This is the structure inside `metadata.Matter` as returned by the RainMaker API.
 *
 * ```json
 * {
 *   "deviceName": "Light",
 *   "deviceType": 269,
 *   "endpoints": {
 *     "0x0": { "clusters": { "servers": { "0x6": { "attributes": [...] } } } },
 *     "0x1": { "clusters": { "servers": { "0x6": {}, "0x8": {}, "0x300": {} } } }
 *   },
 *   "group_id": "...",
 *   "isRainmaker": false
 * }
 * ```
 */
interface ESPRMMatterMetadataInterface {
  /** Device name from Matter Basic Information cluster. */
  deviceName?: string;

  /** Matter device type ID. */
  deviceType?: number;

  /**
   * Nested endpoints object from API response.
   * Keys are hex endpoint IDs ("0x0", "0x1"), values contain cluster info.
   */
  endpoints?: Record<
    string,
    {
      clusters?: {
        servers?: Record<string, { attributes?: string[] | null }>;
        clients?: Record<string, { attributes?: string[] | null }>;
      };
      /**
       * Endpoint DeviceTypeList. Client SDKs write either an id array (`[269]`)
       * or a scalar. Preferred over the legacy node-level `deviceType`.
       */
      deviceType?: number | string | Array<number | string>;
    }
  >;

  /** Group/Fabric ID. */
  group_id?: string;

  /** Indicates if this is a RainMaker node with Matter support. */
  isRainmaker?: boolean;

  /** Allow additional fields from API. */
  [key: string]: any;
}

/**
 * Interface representing the complete Matter node data from the API.
 * This is the raw API response shape used as input to `ESPRMMatterNode.fromMatterMetaData()`.
 *
 * The canonical path for Matter metadata is `metadata.Matter`, matching
 * the other RainMaker client SDKs and the RainMaker backend API (`GET /user/nodes`).
 */
interface ESPRMMatterNodeDataInterface {
  /** RainMaker node ID. */
  id: string;

  /** Node ID alias. */
  node_id?: string;

  /** Node type: "pure_matter" or undefined for rainmaker_matter. */
  node_type?: string;

  /** Indicates if this is a Matter node. */
  is_matter?: boolean;

  /** Role of the user. */
  role?: string;

  /** Primary user flag. */
  primary?: boolean;

  /** Connectivity status. */
  status?: {
    connectivity?: {
      connected?: boolean;
    };
  };

  /**
   * Node metadata from API.
   * Matter-specific data lives at `metadata.Matter`.
   */
  metadata?: {
    /** Matter-specific metadata (canonical path). */
    Matter?: ESPRMMatterMetadataInterface;
    req_id?: string;
    status?: string;
    [key: string]: any;
  };

  /**
   * RainMaker node config in base SDK shape (from {@link transformMatterNodeApiDetails}).
   * Built from `metadata.Matter` for Matter nodes only.
   */
  nodeConfig?: ESPRMNodeConfigInterface;

  /** Live param values keyed by device name (API `params`). */
  params?: Record<string, Record<string, unknown>>;

  /** Node tags from API. */
  tags?: string[];

  /** Matter node ID (64-bit hex) from API `matter_node_id`. */
  matter_node_id?: string;

  /** Mapping timestamp. */
  mapping_timestamp?: number;
}

export { ESPRMMatterMetadataInterface, ESPRMMatterNodeDataInterface };

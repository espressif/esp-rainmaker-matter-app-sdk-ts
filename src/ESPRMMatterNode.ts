/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  ESPRMNode,
  ESPTransportMode,
} from "@espressif/rainmaker-base-sdk";
import {
  ESPRMMatterNodeType,
  ESPRMMatterClusterId,
  ESPRMMatterEndpointInterface,
  ESPRMMatterNodeInterface,
} from "./types/matterNode";
import {
  ESPRMMatterMetadataInterface,
  ESPRMMatterNodeDataInterface,
} from "./types/output";
import { ESPRMMatterBase } from "./ESPRMMatterBase";

export class ESPRMMatterNode extends ESPRMNode implements ESPRMMatterNodeInterface {
  matterNodeId?: string;
  fabricId?: string;
  nodeType: ESPRMMatterNodeType;
  matterDeviceName?: string;
  matterDeviceType?: number;
  isConnected: boolean;
  isLocallyReachable: boolean;
  endpoints: ESPRMMatterEndpointInterface[];
  matterMetadata?: ESPRMMatterMetadataInterface;

  /** Subscription channel order for this node (Matter, notification, etc.). Overrides base for Matter-specific order. */
  declare subscriptionConfig?: { channelOrder?: string[] };

  constructor(data: ESPRMMatterNodeDataInterface) {
    const baseNodeData = {
      id: data.id,
      type: data.node_type,
      isPrimaryUser: data.primary,
      role: data.role,
      metadata: data.metadata,
      connectivityStatus: data.status?.connectivity
        ? {
            isConnected: data.status.connectivity.connected ?? false,
            lastConnectionTimestamp: data.mapping_timestamp ?? Date.now(),
          }
        : undefined,
      transportOrder: [ESPTransportMode.cloud],
      availableTransports: {},
    };

    super(baseNodeData);
    const matterMeta = data.metadata?.Matter;
    this.nodeType = this._parseNodeType(data.node_type, matterMeta);
    this.matterDeviceName = matterMeta?.deviceName;
    this.matterDeviceType = matterMeta?.deviceType;
    this.fabricId = matterMeta?.group_id;
    this.isConnected = data.status?.connectivity?.connected ?? false;
    this.isLocallyReachable = false; // Will be updated by discovery
    this.matterMetadata = matterMeta;

    // Parse endpoints from metadata
    this.endpoints = this._parseEndpoints(matterMeta);

    // Initialize subscriptions based on node type
    this._initSubscriptions();
  }

  /**
   * Creates an ESPRMMatterNode from API response data.
   * This is the recommended way to create instances.
   *
   * @param data - The raw API response data.
   * @returns A new ESPRMMatterNode instance.
   */
  static fromAPIResponse(data: ESPRMMatterNodeDataInterface): ESPRMMatterNode {
    return new ESPRMMatterNode(data);
  }

  /**
   * Checks if this is a pure Matter device (not running Rainmaker firmware).
   */
  get isPureMatter(): boolean {
    return this.nodeType === ESPRMMatterNodeType.pureMatter;
  }

  /**
   * Gets the primary application endpoint (usually endpoint 1).
   * Returns undefined if no application endpoint exists.
   */
  get primaryEndpoint(): ESPRMMatterEndpointInterface | undefined {
    // Endpoint 0 is always root, so we look for endpoint 1 or higher
    return this.endpoints.find((ep) => ep.endpointId > 0);
  }

  /**
   * Checks if the device supports On/Off control.
   */
  get supportsOnOff(): boolean {
    return this.endpoints.some((ep) =>
      ep.serverClusters.includes(ESPRMMatterClusterId.OnOff)
    );
  }

  /**
   * Checks if the device supports Level Control (dimming).
   */
  get supportsLevelControl(): boolean {
    return this.endpoints.some((ep) =>
      ep.serverClusters.includes(ESPRMMatterClusterId.LevelControl)
    );
  }

  /**
   * Checks if the device supports Colour Control.
   */
  get supportsColorControl(): boolean {
    return this.endpoints.some((ep) =>
      ep.serverClusters.includes(ESPRMMatterClusterId.ColorControl)
    );
  }

  // ==========================================================================
  // SUBSCRIPTION MANAGEMENT
  // ==========================================================================

  /**
   * Initialises the subscription configuration based on node type.
   *
   * - Rainmaker+Matter: `["matter", "notification"]`
   *   → Matter attribute subscriptions preferred, cloud notifications as fallback.
   * - Pure Matter: `["matter"]`
   *   → Only local Matter subscriptions (no cloud/notifications).
   *
   * Called once from the constructor.
   */
  private _initSubscriptions(): void {
    if (this.isPureMatter) {
      // Pure Matter: only local — no cloud notifications available
      this.subscriptionConfig = {
        channelOrder: [ESPRMMatterBase.MATTER_SUBSCRIPTION_CHANNEL_ID]
      };
    } else {
      // Rainmaker+Matter: Matter preferred, cloud notifications as fallback
      this.subscriptionConfig = {
        channelOrder: [ESPRMMatterBase.MATTER_SUBSCRIPTION_CHANNEL_ID, "notification"]
      };
    }
  }

  /**
   * Parses the node type from API response.
   * Handles both API format (`isRainmaker`) and native format (`is_rainmaker_node`).
   *
   * @param nodeType - The node_type field from API.
   * @param matterMeta - The Matter metadata.
   * @returns The parsed ESPRMMatterNodeType.
   */
  private _parseNodeType(
    nodeType?: string,
    matterMeta?: ESPRMMatterMetadataInterface
  ): ESPRMMatterNodeType {
    // If node_type is explicitly "pure_matter"
    if (nodeType === "pure_matter") {
      return ESPRMMatterNodeType.pureMatter;
    }

    // Check isRainmaker from metadata
    if (matterMeta?.isRainmaker === false) {
      return ESPRMMatterNodeType.pureMatter;
    }

    // Default to rainmaker_matter for backwards compatibility
    return ESPRMMatterNodeType.rainmakerMatter;
  }

  /**
   * Parses endpoints from Matter metadata.
   *
   * API returns hex-keyed endpoints:
   * `{ "0x0": { clusters: { servers: { "0x6": { attributes: [...] } } } } }`
   *
   * Endpoint IDs and cluster IDs are parsed from hex string keys
   * (e.g. "0x1" → 1, "0x6" → 6, "0x300" → 768).
   *
   * @param matterMeta - The Matter metadata from API.
   * @returns Array of parsed endpoints with cluster IDs.
   */
  private _parseEndpoints(
    matterMeta?: ESPRMMatterMetadataInterface
  ): ESPRMMatterEndpointInterface[] {
    if (!matterMeta?.endpoints) {
      return [];
    }

    const result: ESPRMMatterEndpointInterface[] = [];

    for (const [epKey, epData] of Object.entries(matterMeta.endpoints)) {
      const endpointId = parseInt(epKey, 16);
      if (isNaN(endpointId)) continue;

      const serverClusters: number[] = [];
      const clientClusters: number[] = [];

      if (epData?.clusters?.servers) {
        for (const clusterKey of Object.keys(epData.clusters.servers)) {
          const clusterId = parseInt(clusterKey, 16);
          if (!isNaN(clusterId)) {
            serverClusters.push(clusterId);
          }
        }
      }

      if (epData?.clusters?.clients) {
        for (const clusterKey of Object.keys(epData.clusters.clients)) {
          const clusterId = parseInt(clusterKey, 16);
          if (!isNaN(clusterId)) {
            clientClusters.push(clusterId);
          }
        }
      }

      result.push({
        endpointId,
        serverClusters,
        clientClusters,
        deviceType: endpointId === 1 ? matterMeta.deviceType : undefined,
      });
    }

    return result;
  }
}


/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMNode } from "@espressif/rainmaker-base-sdk";
import { mapMatterNodeData } from "./services/ESPRMMatterHelpers/TransformMatterNodeDetails/ProcessMatter";
import {
  mapRainMakerNodeData,
  toRainmakerNode,
} from "./services/ESPRMMatterHelpers/TransformMatterNodeDetails/ProcessRainmaker";
import { transformMatterNodeDevices } from "./services/ESPRMMatterHelpers/TransformMatterNodeDetails/TransformDevice";
import {
  ESPRMMatterNodeType,
  ESPRMMatterEndpointInterface,
  ESPRMMatterNodeInterface,
} from "./types/node";
import {
  ESPRMMatterMetadataInterface,
  ESPRMMatterNodeDataInterface,
} from "./types/node/api";
import { ESPRMMatterBase } from "./ESPRMMatterBase";
import {
  buildMatterEndpoints,
  parseMatterNodeType,
} from "./utils/matterNodeUtils";
import { DEFAULT_MATTER_TRANSPORT_ORDER } from "./utils/constants";

export class ESPRMMatterNode extends ESPRMNode implements ESPRMMatterNodeInterface {
  matterNodeId?: string;
  fabricId?: string;
  nodeType: ESPRMMatterNodeType;
  isConnected: boolean;
  isLocallyReachable: boolean;
  endpoints: ESPRMMatterEndpointInterface[];
  matterMetadata?: ESPRMMatterMetadataInterface;
  isMatter = true;


  /** Subscription channel order for this node (Matter, notification, etc.). Overrides base for Matter-specific order. */
  declare subscriptionConfig?: { channelOrder?: string[] };

  constructor(data: ESPRMMatterNodeDataInterface | Record<string, unknown>) {
    const cloudNodeData = data as Record<string, unknown>;
    const nodeConfig = mapMatterNodeData(cloudNodeData);
    const rainmakerData = mapRainMakerNodeData(cloudNodeData);

    super(toRainmakerNode(cloudNodeData, nodeConfig ?? undefined));

    const matterMeta = rainmakerData.metadata?.Matter as
      | ESPRMMatterMetadataInterface
      | undefined;
    this.matterNodeId = rainmakerData.matter_node_id;
    this.nodeType = parseMatterNodeType(
      rainmakerData.node_type,
      matterMeta
    );
    this.fabricId = matterMeta?.group_id;
    this.isConnected = rainmakerData.status?.connectivity?.connected ?? false;
    this.isLocallyReachable = false; // Will be updated by discovery
    this.endpoints = buildMatterEndpoints(matterMeta);
    this.matterMetadata = matterMeta;

    if (nodeConfig !== null) {
      transformMatterNodeDevices(this, matterMeta);
    }

    this.transportOrder = [...DEFAULT_MATTER_TRANSPORT_ORDER];
    this.availableTransports = {};

    this.subscriptionConfig = {
      channelOrder: [ESPRMMatterBase.MATTER_SUBSCRIPTION_CHANNEL_ID],
    };
  }

  /**
   * Creates an {@link ESPRMMatterNode} from RainMaker API node details.
   *
   * This is the recommended factory for nodes returned by user/group node list APIs.
   * It parses `metadata.Matter` into endpoints, clusters, and device properties.
   *
   * @param data - Node details object including `metadata.Matter`.
   * @returns A new {@link ESPRMMatterNode} instance.
   *
   * @example
   * ```typescript
   * const { nodeDetails } = await user.getNodeDetails({ nodeId });
   * const matterNode = ESPRMMatterNode.fromMatterMetaData(nodeDetails);
   *
   * console.log(matterNode.matterDeviceName, matterNode.endpoints.length);
   * ```
   */
  static fromMatterMetaData(
    data: ESPRMMatterNodeDataInterface | Record<string, unknown>
  ): ESPRMMatterNode {
    return new ESPRMMatterNode(data);
  }

  /** Device name from the Matter Basic Information cluster (`metadata.Matter.deviceName`). */
  get matterDeviceName(): string | undefined {
    return this.matterMetadata?.deviceName;
  }

  /** Matter device type ID from metadata (`metadata.Matter.deviceType`). */
  get matterDeviceType(): number | undefined {
    return this.matterMetadata?.deviceType;
  }

}


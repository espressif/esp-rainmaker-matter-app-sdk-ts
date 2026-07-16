/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import type { ESPRMNode } from "@espressif/rainmaker-base-sdk";

/**
 * Matter SDK event types emitted through `ESPRMUser.subscribe`.
 */
export const ESPRMMatterEventType = {
  matterLocalDiscovery: "com.espressif.event.matterLocalDiscovery",
  matterLocalDiscoveryLost: "com.espressif.event.matterLocalDiscoveryLost",
  matterControllerFound: "com.espressif.event.matterControllerFound",
  matterControllerLost: "com.espressif.event.matterControllerLost"
} as const;

export type ESPRMMatterEventType =
  (typeof ESPRMMatterEventType)[keyof typeof ESPRMMatterEventType];

export interface ESPMatterLocalTransportMetadata {
  host?: string;
  port?: number;
  fabricId?: string;
  compressedFabricId?: string;
  matterNodeId?: string;
}

export interface ESPMatterLocalDiscoveryEventData {
  nodeId?: string;
  matterNodeId?: string;
  fabricId?: string;
  compressedFabricId?: string;
  host?: string;
  port?: number;
  transportDetails: {
    type: string;
    metadata: ESPMatterLocalTransportMetadata;
  };
  raw: Record<string, unknown>;
}

export interface ESPNodeUpdateData {
  nodeId: string;
  source: string;
  eventType: string;
  payload: Record<string, any>;
  metadata?: Record<string, any>;
}

export interface ESPSubscriptionChannelInterface {
  readonly channelId: string;
  initialize(): Promise<void>;
  supportsNode(node: ESPRMNode): boolean;
  subscribe(
    callback: (update: ESPNodeUpdateData) => void,
    nodeId?: string
  ): Promise<void>;
  unsubscribe(nodeId?: string): Promise<void>;
  dispose(): Promise<void>;
}

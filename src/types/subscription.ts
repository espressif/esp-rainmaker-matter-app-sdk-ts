/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import type { ESPRMNode } from "@espressif/rainmaker-base-sdk";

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

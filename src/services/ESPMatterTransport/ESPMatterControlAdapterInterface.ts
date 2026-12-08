/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ESPMatterInitConfig {
  fabricId: string;
  groupId: string;
  rootCa?: string;
  ipk?: string;
  groupCatIdOperate?: string;
}

export interface ESPMatterControlResult {
  success: boolean;
  error?: string;
  data?: Record<string, unknown>;
}

export interface ESPMatterAttributeReadResult extends ESPMatterControlResult {
  value?: unknown;
}

export interface ESPMatterSubscribeAttribute {
  endpoint: number;
  clusterId: number;
  attributeId: number;
}

export interface ESPMatterAttributeReport {
  endpoint: number;
  clusterId: number;
  attributeId: number;
  value: unknown;
}

export interface ESPMatterSubscribeResult extends ESPMatterControlResult {
  unsubscribe?: () => void;
}

/** Platform Matter control bridge — one controller per fabric. */
export interface ESPMatterControlAdapterInterface {
  init?(config: ESPMatterInitConfig): Promise<ESPMatterControlResult>;
  shutdown?(): Promise<ESPMatterControlResult>;

  read(
    matterNodeId: string,
    endpoint: number,
    clusterId: number,
    attributeId: number
  ): Promise<ESPMatterAttributeReadResult>;

  write(
    matterNodeId: string,
    endpoint: number,
    clusterId: number,
    attributeId: number,
    value: unknown
  ): Promise<ESPMatterControlResult>;

  invoke(
    matterNodeId: string,
    endpoint: number,
    clusterId: number,
    commandId: number,
    payload?: Record<string, unknown>
  ): Promise<ESPMatterControlResult>;

  subscribe(
    matterNodeId: string,
    attributes: ESPMatterSubscribeAttribute[],
    callback: (report: ESPMatterAttributeReport) => void
  ): Promise<ESPMatterSubscribeResult>;
}

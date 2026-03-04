/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMMatterClusterId } from "../../types/matterNode";

interface ESPMatterControlResult {
  success: boolean;
  error?: string;
  data?: Record<string, any>;
}

interface ESPMatterAttributeReadResult extends ESPMatterControlResult {
  value?: any;
}

/** Native bridge: OnOff (6), LevelControl (8), ColorControl (768). One controller per fabric. */
interface ESPMatterControlAdapterInterface {
  turnOn(matterNodeId: string, endpoint: number): Promise<ESPMatterControlResult>;
  turnOff(matterNodeId: string, endpoint: number): Promise<ESPMatterControlResult>;
  toggle(matterNodeId: string, endpoint: number): Promise<ESPMatterControlResult>;
  getOnOffState(
    matterNodeId: string,
    endpoint: number
  ): Promise<ESPMatterAttributeReadResult>;

  setLevel(
    matterNodeId: string,
    endpoint: number,
    level: number,
    transitionTime?: number
  ): Promise<ESPMatterControlResult>;

  getLevel(
    matterNodeId: string,
    endpoint: number
  ): Promise<ESPMatterAttributeReadResult>;

  setHueSaturation(
    matterNodeId: string,
    endpoint: number,
    hue: number,
    saturation: number,
    transitionTime?: number
  ): Promise<ESPMatterControlResult>;

  setColorTemperature(
    matterNodeId: string,
    endpoint: number,
    colorTemperatureMireds: number,
    transitionTime?: number
  ): Promise<ESPMatterControlResult>;

  getColorState(
    matterNodeId: string,
    endpoint: number
  ): Promise<ESPMatterAttributeReadResult>;

  readAttribute(
    matterNodeId: string,
    endpoint: number,
    clusterId: ESPRMMatterClusterId | number,
    attributeId: number
  ): Promise<ESPMatterAttributeReadResult>;

  writeAttribute(
    matterNodeId: string,
    endpoint: number,
    clusterId: ESPRMMatterClusterId | number,
    attributeId: number,
    value: any
  ): Promise<ESPMatterControlResult>;

  invokeCommand(
    matterNodeId: string,
    endpoint: number,
    clusterId: ESPRMMatterClusterId | number,
    commandId: number,
    payload?: Record<string, any>
  ): Promise<ESPMatterControlResult>;

  // ==========================================================================
  // CONNECTION MANAGEMENT
  // ==========================================================================

  isConnected(matterNodeId: string): Promise<boolean>;
  connect(matterNodeId: string): Promise<ESPMatterControlResult>;
  subscribeToLightAttributes(
    matterNodeId: string,
    endpoint: number
  ): Promise<ESPMatterControlResult>;
  unsubscribeFromDevice(matterNodeId: string): Promise<ESPMatterControlResult>;
  onAttributeUpdate(
    matterNodeId: string,
    callback: (event: { paramName: string; value: any }) => void
  ): () => void;
}

export {
  ESPMatterControlAdapterInterface,
  ESPMatterControlResult,
  ESPMatterAttributeReadResult,
};


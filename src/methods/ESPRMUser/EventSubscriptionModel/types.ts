/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMUser } from "@espressif/rainmaker-base-sdk";
import { ESPMatterDiscoveryParamsInterface } from "../../../types/io/input";
import { ESPRMMatterEventType } from "../../../types/subscription";

export type ESPRMEventCallback = (arg: unknown) => void;
export type ESPRMEventCallbackInput = ESPRMEventCallback | ESPRMEventCallback[];

export type ESPRMSubscribeMethod = (
  event: ESPRMMatterEventType | string,
  callback: ESPRMEventCallbackInput,
  discoveryConfig?: ESPMatterDiscoveryParamsInterface
) => void;

export type ESPRMUnsubscribeMethod = (
  event: ESPRMMatterEventType | string,
  callback: ESPRMEventCallback
) => void;

export type ESPRMTriggerMethod = (
  event: ESPRMMatterEventType | string,
  arg: unknown
) => void;

export type ESPRMRemoveAllCallbacksMethod = (
  event?: ESPRMMatterEventType | string
) => void;

export interface OriginalEventMethods {
  subscribe: ESPRMSubscribeMethod | undefined;
  unsubscribe: ESPRMUnsubscribeMethod | undefined;
  trigger: ESPRMTriggerMethod | undefined;
  removeAllCallbacks: ESPRMRemoveAllCallbacksMethod | undefined;
}

export interface MatterDiscoveryState {
  cleanupDiscovery: (() => void) | null;
  cleanupLostListener: (() => void) | null;
  pendingDiscoveryStart: Promise<void> | null;
  discoveryParams: ESPMatterDiscoveryParamsInterface;
}

export interface ESPRMUserWithMatterState extends ESPRMUser {
  __matterDiscoveryState?: MatterDiscoveryState;
}

export interface EventModelContext {
  isMatterDiscoveryEvent(event: string): boolean;
  addCallbacks(
    user: ESPRMUser,
    event: string,
    callbackInput: ESPRMEventCallbackInput
  ): void;
  removeCallback(user: ESPRMUser, event: string, callback: ESPRMEventCallback): void;
  callbackCount(user: ESPRMUser, event: string): number;
  dispatchCallbacks(user: ESPRMUser, event: string, arg: unknown): void;
  setDiscoveryParams(
    user: ESPRMUser,
    discoveryConfig?: ESPMatterDiscoveryParamsInterface
  ): void;
  ensureDiscoveryStarted(user: ESPRMUser): void;
  ensureLostListener(user: ESPRMUser): void;
  stopDiscovery(user: ESPRMUser): void;
  stopLostListener(user: ESPRMUser): void;
}


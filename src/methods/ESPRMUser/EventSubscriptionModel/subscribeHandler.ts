/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMUser } from "@espressif/rainmaker-base-sdk";
import { ESPMatterDiscoveryParamsInterface } from "../../../types/io/input";
import { ESPRMMatterEventType } from "../../../types/subscription";
import { ESPRMEventCallbackInput, ESPRMSubscribeMethod, EventModelContext } from "./types";

/**
 * Builds a Matter-aware `subscribe` wrapper.
 *
 * Flow:
 * 1) Non-Matter event -> forward to parent subscribe (or local fallback callback add).
 * 2) Matter event -> optionally update discovery params from caller config.
 * 3) Register callback locally, ensure discovery browse is started, and
 *    attach lost-listener only for lost-event subscriptions.
 */
export function createSubscribeHandler(
  user: ESPRMUser,
  originalSubscribe: ESPRMSubscribeMethod | undefined,
  context: EventModelContext
): ESPRMSubscribeMethod {
  return (
    event: ESPRMMatterEventType | string,
    callback: ESPRMEventCallbackInput,
    discoveryConfig?: ESPMatterDiscoveryParamsInterface
  ): void => {
    // Case 1: explicit non-Matter event. Preserve parent behavior.
    if (!context.isMatterDiscoveryEvent(event)) {
      if (typeof originalSubscribe === "function") {
        originalSubscribe.call(user, event, callback, discoveryConfig);
        return;
      }
      // Fallback when parent method is unavailable.
      context.addCallbacks(user, event, callback);
      return;
    }

    // Case 2: Matter event path.
    // Apply caller-supplied discovery config only when provided.
    context.setDiscoveryParams(user, discoveryConfig);

    // Register callback for this Matter event.
    context.addCallbacks(user, event, callback);

    // Ensure discovery browse lifecycle is active.
    context.ensureDiscoveryStarted(user);

    // Lost listener is required only for lost-event subscriptions.
    if (event === ESPRMMatterEventType.matterLocalDiscoveryLost) {
      context.ensureLostListener(user);
    }
  };
}


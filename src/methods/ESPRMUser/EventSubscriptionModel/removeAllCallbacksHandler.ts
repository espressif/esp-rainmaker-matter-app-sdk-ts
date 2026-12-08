/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMUser } from "@espressif/rainmaker-base-sdk";
import { ESPRMMatterEventType } from "../../../types/subscription";
import { ESPRMRemoveAllCallbacksMethod, EventModelContext } from "./types";

/**
 * Builds a Matter-aware `removeAllCallbacks` wrapper.
 *
 * Flow:
 * 1) Non-Matter event key -> defer to parent implementation (or local fallback delete).
 * 2) No event key (clear all) -> stop Matter discovery first, then clear all callbacks.
 * 3) Matter event key only -> delete callbacks for that event, then conditionally
 *    teardown lost-listener or full discovery depending on remaining callback counts.
 */
export function createRemoveAllCallbacksHandler(
  user: ESPRMUser,
  originalRemoveAllCallbacks: ESPRMRemoveAllCallbacksMethod | undefined,
  context: EventModelContext
): ESPRMRemoveAllCallbacksMethod {
  return (event): void => {
    // Case 1: explicit non-Matter event. Keep parent behavior unchanged.
    if (event && !context.isMatterDiscoveryEvent(event)) {
      if (typeof originalRemoveAllCallbacks === "function") {
        originalRemoveAllCallbacks.call(user, event);
        return;
      }
      // Fallback when parent method is unavailable.
      delete ESPRMUser.eventCallbacks[event];
      return;
    }

    // Case 2: no event provided -> remove everything.
    // Stop discovery first to avoid dangling platform listeners.
    if (!event) {
      context.stopDiscovery(user);
      if (typeof originalRemoveAllCallbacks === "function") {
        originalRemoveAllCallbacks.call(user);
        return;
      }
      // Local fallback clears the full callback map.
      ESPRMUser.eventCallbacks = {};
      return;
    }

    // Case 3: Matter event key only.
    delete ESPRMUser.eventCallbacks[event];

    // If no Matter discovery callbacks remain at all, stop complete discovery lifecycle.
    if (
      context.callbackCount(user, ESPRMMatterEventType.matterLocalDiscovery) === 0 &&
      context.callbackCount(user, ESPRMMatterEventType.matterLocalDiscoveryLost) === 0
    ) {
      context.stopDiscovery(user);
      return;
    }

    // If only "lost" callbacks became zero, teardown only lost-listener path.
    // Discovery browse may still continue for discovery callbacks.
    if (
      event === ESPRMMatterEventType.matterLocalDiscoveryLost &&
      context.callbackCount(user, ESPRMMatterEventType.matterLocalDiscoveryLost) === 0
    ) {
      context.stopLostListener(user);
    }
  };
}


/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMUser } from "@espressif/rainmaker-base-sdk";
import { ESPRMMatterEventType } from "../../../types/subscription";
import { ESPRMUnsubscribeMethod, EventModelContext } from "./types";

/**
 * Builds a Matter-aware `unsubscribe` wrapper.
 *
 * Flow:
 * 1) Non-Matter event -> forward to parent unsubscribe (or local fallback remove).
 * 2) Matter event -> remove callback from SDK registry.
 * 3) Recompute remaining Matter callback counts and teardown:
 *    - stop only lost-listener when lost callbacks reach zero
 *    - stop full discovery when both discovery and lost callbacks are zero
 */
export function createUnsubscribeHandler(
  user: ESPRMUser,
  originalUnsubscribe: ESPRMUnsubscribeMethod | undefined,
  context: EventModelContext
): ESPRMUnsubscribeMethod {
  return (event, callback): void => {
    // Case 1: non-Matter event. Preserve parent behavior.
    if (!context.isMatterDiscoveryEvent(event)) {
      if (typeof originalUnsubscribe === "function") {
        originalUnsubscribe.call(user, event, callback);
        return;
      }
      // Fallback when parent method is unavailable.
      context.removeCallback(user, event, callback);
      return;
    }

    // Case 2: Matter event path.
    context.removeCallback(user, event, callback);

    // Case 3: evaluate whether listeners/discovery should be torn down.
    const localDiscoveryCount = context.callbackCount(
      user,
      ESPRMMatterEventType.matterLocalDiscovery
    );
    const localDiscoveryLostCount = context.callbackCount(
      user,
      ESPRMMatterEventType.matterLocalDiscoveryLost
    );

    // No lost callbacks left -> stop only lost-listener path.
    if (localDiscoveryLostCount === 0) {
      context.stopLostListener(user);
    }

    // No discovery callbacks of either type left -> stop full discovery lifecycle.
    if (localDiscoveryCount === 0 && localDiscoveryLostCount === 0) {
      context.stopDiscovery(user);
    }
  };
}


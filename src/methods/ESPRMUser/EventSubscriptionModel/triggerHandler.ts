/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMUser } from "@espressif/rainmaker-base-sdk";
import { ESPRMTriggerMethod, EventModelContext } from "./types";

/**
 * Builds a Matter-aware `trigger` wrapper.
 *
 * Flow:
 * 1) Non-Matter event -> forward to parent trigger implementation.
 * 2) Matter event -> dispatch from SDK-managed callback registry.
 */
export function createTriggerHandler(
  user: ESPRMUser,
  originalTrigger: ESPRMTriggerMethod | undefined,
  context: EventModelContext
): ESPRMTriggerMethod {
  return (event, arg): void => {
    // Case 1: non-Matter events keep parent behavior unchanged.
    if (!context.isMatterDiscoveryEvent(event) && typeof originalTrigger === "function") {
      originalTrigger.call(user, event, arg);
      return;
    }

    // Case 2: Matter discovery events are dispatched from SDK callback storage.
    context.dispatchCallbacks(user, event, arg);
  };
}


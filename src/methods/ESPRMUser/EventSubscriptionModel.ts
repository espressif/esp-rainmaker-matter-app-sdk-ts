/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMUser } from "@espressif/rainmaker-base-sdk";
import { ESPMatterDiscoveryParamsInterface } from "../../types/io/input";
import { ESPRMMatterEventType } from "../../types/subscription";
import { createSubscribeHandler } from "./EventSubscriptionModel/subscribeHandler";
import { createUnsubscribeHandler } from "./EventSubscriptionModel/unsubscribeHandler";
import { createTriggerHandler } from "./EventSubscriptionModel/triggerHandler";
import { createRemoveAllCallbacksHandler } from "./EventSubscriptionModel/removeAllCallbacksHandler";
import {
  ESPRMEventCallback,
  ESPRMEventCallbackInput,
  OriginalEventMethods,
} from "./EventSubscriptionModel/types";
import { createEventModelContext } from "../../utils/EventSubscriptionModel";

/**
 * Extends base SDK `ESPRMUser` event methods with Matter local discovery events.
 * Keeps one unified `subscribe/unsubscribe` API surface for app developers.
 */
declare module "@espressif/rainmaker-base-sdk/ESPRMUser" {
  interface ESPRMUser {
    /**
     * Registers one or more callbacks for a user event.
     * For Matter discovery events, this automatically starts SDK-managed local discovery.
     *
     * Example:
     * ```ts
     * user.subscribe(
     *   ESPRMMatterEventType.matterLocalDiscovery,
     *   (event) => {
     *     console.log("Discovered node:", event.nodeId, event.transportDetails);
     *   },
     *   { serviceType: "_matter._tcp.", domain: "local." }
     * );
     * ```
     */
    subscribe(
      event: ESPRMMatterEventType | string,
      callback: ESPRMEventCallbackInput,
      discoveryConfig?: ESPMatterDiscoveryParamsInterface
    ): void;

    /**
     * Removes a specific callback from an event.
     * When the last Matter discovery callback is removed, SDK discovery listeners are cleaned up.
     *
     * Example:
     * ```ts
     * const onLost = (event: unknown) => console.log("Lost:", event);
     * user.subscribe(ESPRMMatterEventType.matterLocalDiscoveryLost, onLost);
     * user.unsubscribe(ESPRMMatterEventType.matterLocalDiscoveryLost, onLost);
     * ```
     */
    unsubscribe(
      event: ESPRMMatterEventType | string,
      callback: ESPRMEventCallback
    ): void;

    /**
     * Triggers callbacks for the given event with the provided payload.
     * This is used internally by the SDK for discovery/lost dispatch and can also be used for custom events.
     *
     * Example:
     * ```ts
     * user.trigger("com.example.customEvent", { ok: true });
     * ```
     */
    trigger(event: ESPRMMatterEventType | string, arg: unknown): void;

    /**
     * Clears callbacks for one event or all events.
     * Clearing Matter discovery events also performs associated discovery teardown when required.
     *
     * Example:
     * ```ts
     * user.removeAllCallbacks(ESPRMMatterEventType.matterLocalDiscovery);
     * user.removeAllCallbacks();
     * ```
     */
    removeAllCallbacks(event?: ESPRMMatterEventType | string): void;
  }
}

/**
 * Installs Matter-aware event handlers on `ESPRMUser` while preserving parent behavior.
 *
 * The installer captures existing base-sdk methods first, then overrides each method
 * with a wrapper that:
 * - handles Matter discovery events through SDK context helpers
 * - forwards non-Matter events to the original parent implementation
 */
function installMatterEventSubscriptionModel(): void {
  // Shared context for callback bookkeeping + discovery lifecycle operations.
  const context = createEventModelContext();

  // Snapshot parent/base methods before overriding the prototype.
  const originalMethods: OriginalEventMethods = {
    subscribe: ESPRMUser.prototype.subscribe,
    unsubscribe: ESPRMUser.prototype.unsubscribe,
    trigger: ESPRMUser.prototype.trigger,
    removeAllCallbacks: ESPRMUser.prototype.removeAllCallbacks,
  };

  // Wrap `subscribe` to bootstrap Matter discovery when relevant.
  ESPRMUser.prototype.subscribe = function (
    event: ESPRMMatterEventType | string,
    callback: ESPRMEventCallbackInput,
    discoveryConfig?: ESPMatterDiscoveryParamsInterface
  ): void {
    return createSubscribeHandler(this, originalMethods.subscribe, context)(
      event,
      callback,
      discoveryConfig
    );
  };

  // Wrap `unsubscribe` to teardown discovery listeners when last callback is removed.
  ESPRMUser.prototype.unsubscribe = function (
    event: ESPRMMatterEventType | string,
    callback: ESPRMEventCallback
  ): void {
    return createUnsubscribeHandler(this, originalMethods.unsubscribe, context)(
      event,
      callback
    );
  };

  // Wrap `trigger` so Matter events dispatch via SDK callback map, others use parent path.
  ESPRMUser.prototype.trigger = function (
    event: ESPRMMatterEventType | string,
    arg: unknown
  ): void {
    return createTriggerHandler(this, originalMethods.trigger, context)(event, arg);
  };

  // Wrap `removeAllCallbacks` with Matter-aware cleanup semantics.
  ESPRMUser.prototype.removeAllCallbacks = function (
    event?: ESPRMMatterEventType | string
  ): void {
    return createRemoveAllCallbacksHandler(
      this,
      originalMethods.removeAllCallbacks,
      context
    )(event);
  };
}

installMatterEventSubscriptionModel();

/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMUser } from "@espressif/rainmaker-base-sdk";
import { ESPRMMatterBase } from "../ESPRMMatterBase";
import { ESPMatterDiscoveryParamsInterface } from "../types/io/input";
import { ESPRMMatterEventType } from "../types/subscription";
import {
  updateMatterNodeFromDiscoveryPayload,
  updateMatterNodeFromLostPayload,
} from "../services/ESPRMMatterHelpers/MatterNodeRegistry";
import { MatterDiscoveryDefaults } from "./constants";
import {
  ESPRMUserWithMatterState,
  EventModelContext,
  MatterDiscoveryState,
  ESPRMEventCallbackInput,
  ESPRMEventCallback,
} from "../methods/ESPRMUser/EventSubscriptionModel/types";

/**
 * Utilities backing the Matter-aware `ESPRMUser` event subscription model.
 *
 * This module is intentionally framework-agnostic and focuses on:
 * - discovery configuration normalization
 * - per-user discovery lifecycle state
 * - callback registry operations
 * - discovery/lost listener start-stop orchestration
 *
 * `createEventModelContext()` is the main export used by method handlers.
 */

/**
 * Normalizes discovery config with SDK defaults.
 *
 * Example:
 * ```ts
 * const config = normalizeDiscoveryParams({
 *   serviceType: "_matter._tcp.",
 * });
 * // => { serviceType: "_matter._tcp.", domain: "local." }
 * ```
 */
export function normalizeDiscoveryParams(
  params?: ESPMatterDiscoveryParamsInterface
): ESPMatterDiscoveryParamsInterface {
  return {
    serviceType: params?.serviceType ?? MatterDiscoveryDefaults.SERVICE_TYPE,
    domain: params?.domain ?? MatterDiscoveryDefaults.DOMAIN,
  };
}

/**
 * Returns per-user mutable discovery state.
 * State is lazily initialized and stored on the `ESPRMUser` instance.
 *
 * Why this exists:
 * - keeps discovery lifecycle scoped to a specific user object
 * - prevents duplicate start/listener registration
 * - preserves discovery params across subscribe/unsubscribe calls
 */
function getMatterDiscoveryState(user: ESPRMUser): MatterDiscoveryState {
  const userWithState = user as ESPRMUserWithMatterState;
  if (!userWithState.__matterDiscoveryState) {
    userWithState.__matterDiscoveryState = {
      cleanupDiscovery: null,
      cleanupLostListener: null,
      pendingDiscoveryStart: null,
      discoveryParams: normalizeDiscoveryParams(),
    };
  }
  return userWithState.__matterDiscoveryState;
}

/**
 * Returns true only for Matter discovery event keys managed by this model.
 *
 * Supported keys:
 * - `ESPRMMatterEventType.matterLocalDiscovery`
 * - `ESPRMMatterEventType.matterLocalDiscoveryLost`
 */
function isMatterDiscoveryEvent(event: string): boolean {
  return (
    event === ESPRMMatterEventType.matterLocalDiscovery ||
    event === ESPRMMatterEventType.matterLocalDiscoveryLost
  );
}

/**
 * Normalizes callback input to array form for shared callback bookkeeping.
 *
 * Example:
 * ```ts
 * normalizeCallbacks(cb);       // [cb]
 * normalizeCallbacks([a, b]);   // [a, b]
 * ```
 */
function normalizeCallbacks(input: ESPRMEventCallbackInput): ESPRMEventCallback[] {
  return Array.isArray(input) ? input : [input];
}

/**
 * Creates the context object used by subscribe/unsubscribe/trigger/removeAll handlers.
 * It centralizes callback registry operations and discovery lifecycle transitions.
 *
 * Example:
 * ```ts
 * const context = createEventModelContext();
 * context.addCallbacks(user, "my.event", cb);
 * ```
 */
function addEventCallbacks(
  _user: ESPRMUser,
  event: string,
  callbackInput: ESPRMEventCallbackInput
): void {
  if (!ESPRMUser.eventCallbacks[event]) {
    ESPRMUser.eventCallbacks[event] = [];
  }
  ESPRMUser.eventCallbacks[event].push(...normalizeCallbacks(callbackInput));
}

/**
 * Removes only the requested callback from an event key.
 * Other callbacks for the same event remain registered.
 */
function removeEventCallback(
  _user: ESPRMUser,
  event: string,
  callback: ESPRMEventCallback
): void {
  if (!ESPRMUser.eventCallbacks[event]) {
    return;
  }
  ESPRMUser.eventCallbacks[event] = ESPRMUser.eventCallbacks[event].filter(
    (registeredCallback) => registeredCallback !== callback
  );
}

/**
 * Returns how many callbacks are currently registered for an event key.
 *
 * This is used by unsubscribe/removeAll flows to decide teardown strategy.
 */
function getCallbackCount(_user: ESPRMUser, event: string): number {
  return ESPRMUser.eventCallbacks[event]?.length ?? 0;
}

/**
 * Dispatches payload to all callbacks registered for an event key.
 *
 * Dispatch is synchronous and follows registration order.
 */
function dispatchEventCallbacks(
  _user: ESPRMUser,
  event: string,
  arg: unknown
): void {
  ESPRMUser.eventCallbacks[event]?.forEach((callback) => callback(arg));
}

/**
 * Stores user-provided discovery settings after normalizing with SDK defaults.
 *
 * When no config is provided, existing state is preserved.
 */
function setUserDiscoveryParams(
  user: ESPRMUser,
  discoveryConfig?: ESPMatterDiscoveryParamsInterface
): void {
  if (!discoveryConfig) {
    return;
  }
  const state = getMatterDiscoveryState(user);
  state.discoveryParams = normalizeDiscoveryParams(discoveryConfig);
}

/**
 * Starts local discovery once for the user instance and wires discovered events.
 *
 * Safety rules:
 * - no-op when adapter is unavailable
 * - no-op when discovery is already started or currently starting
 * - always clears pending state on success/failure
 *
 * Discovered payloads are normalized via `MatterNodeRegistry` helpers before
 * being emitted through `user.trigger(...)`.
 */
function ensureUserDiscoveryStarted(user: ESPRMUser): void {
  const adapter = ESPRMMatterBase.ESPMatterLocalDiscoveryAdapter;
  if (!adapter) {
    return;
  }
  const state = getMatterDiscoveryState(user);
  if (state.cleanupDiscovery || state.pendingDiscoveryStart) {
    return;
  }

  state.pendingDiscoveryStart = Promise.resolve(
    adapter.startDiscovery(
      (rawData: Record<string, unknown>) => {
        user.trigger(
          ESPRMMatterEventType.matterLocalDiscovery,
          updateMatterNodeFromDiscoveryPayload(rawData)
        );
      },
      state.discoveryParams
    )
  )
    .then((cleanup) => {
      state.cleanupDiscovery = typeof cleanup === "function" ? cleanup : null;
      state.pendingDiscoveryStart = null;
    })
    .catch((error) => {
      state.cleanupDiscovery = null;
      state.pendingDiscoveryStart = null;
      console.error("[MatterDiscovery] Failed to start discovery:", error);
    });
}

/**
 * Attaches "lost" listener once and routes payloads through SDK trigger path.
 *
 * Safety rules:
 * - no-op when adapter has no lost-listener capability
 * - no-op when listener is already attached
 *
 * Lost payloads are normalized via `MatterNodeRegistry` helpers before emit.
 */
function ensureUserLostListener(user: ESPRMUser): void {
  const adapter = ESPRMMatterBase.ESPMatterLocalDiscoveryAdapter;
  if (!adapter?.addLostListener) {
    return;
  }
  const state = getMatterDiscoveryState(user);
  if (state.cleanupLostListener) {
    return;
  }

  void Promise.resolve(
    adapter.addLostListener(
      (rawData: Record<string, unknown>) => {
        user.trigger(
          ESPRMMatterEventType.matterLocalDiscoveryLost,
          updateMatterNodeFromLostPayload(rawData)
        );
      },
      state.discoveryParams
    )
  )
    .then((cleanup) => {
      state.cleanupLostListener = typeof cleanup === "function" ? cleanup : null;
    })
    .catch((error) => {
      console.error("[MatterDiscovery] Failed to register lost listener:", error);
    });
}

/**
 * Stops only the lost-listener path for the current user.
 * Discovery browse can continue if discovery callbacks are still active.
 */
function stopUserLostListener(user: ESPRMUser): void {
  const state = getMatterDiscoveryState(user);
  state.cleanupLostListener?.();
  state.cleanupLostListener = null;
}

/**
 * Fully tears down discovery for the current user.
 * This removes callbacks/listeners and asks adapter to stop browsing.
 *
 * Stop order:
 * 1) invoke stored cleanup functions
 * 2) reset in-memory state handles
 * 3) ask adapter to stop by service type (preferred) or fallback to global stop
 */
function stopUserDiscovery(user: ESPRMUser): void {
  const state = getMatterDiscoveryState(user);
  const adapter = ESPRMMatterBase.ESPMatterLocalDiscoveryAdapter;
  const { serviceType } = state.discoveryParams;

  state.cleanupDiscovery?.();
  state.cleanupLostListener?.();
  state.cleanupDiscovery = null;
  state.cleanupLostListener = null;
  state.pendingDiscoveryStart = null;

  if (!adapter) {
    return;
  }
  if (adapter.stopDiscoveryForType) {
    void Promise.resolve(adapter.stopDiscoveryForType(serviceType)).catch((error) => {
      console.error("[MatterDiscovery] Failed to stop discovery type:", error);
    });
    return;
  }
  if (adapter.stopDiscovery) {
    void Promise.resolve(adapter.stopDiscovery()).catch((error) => {
      console.error("[MatterDiscovery] Failed to stop discovery:", error);
    });
  }
}

/**
 * Builds the context consumed by EventSubscriptionModel method handlers.
 *
 * Returned object intentionally groups small focused operations so handlers stay
 * simple and read as high-level flow definitions.
 */
export function createEventModelContext(): EventModelContext {
  return {
    isMatterDiscoveryEvent,
    addCallbacks: addEventCallbacks,
    removeCallback: removeEventCallback,
    callbackCount: getCallbackCount,
    dispatchCallbacks: dispatchEventCallbacks,
    setDiscoveryParams: setUserDiscoveryParams,
    ensureDiscoveryStarted: ensureUserDiscoveryStarted,
    ensureLostListener: ensureUserLostListener,
    stopLostListener: stopUserLostListener,
    stopDiscovery: stopUserDiscovery,
  };
}


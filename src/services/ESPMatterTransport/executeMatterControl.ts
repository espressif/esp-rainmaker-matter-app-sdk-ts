/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMNode } from "@espressif/rainmaker-base-sdk";
import {
  ESPMatterTransportMode,
  MatterControlOperations,
} from "../../utils/constants";
import {
  getCustomTransport,
  throwNodeUnreachable,
} from "../../utils/matterNodeUtils";
import type {
  MatterControlInput,
  MatterControlRequest,
  MatterTransportHandler,
} from "../../types/io/input";
import type {
  MatterControlReadResult,
  MatterControlResult,
} from "../../types/io/output";
import { matterLocalControlHandler } from "./matterLocalControlHandler";
import { matterControllerControlHandler } from "./matterControllerControlHandler";

/**
 * SDK-provided handlers keyed by transport mode (e.g. `matter_local`).
 * A matching entry in `node.customTransportManagers` takes precedence;
 * the built-in handler is the fallback. Export this map to register
 * additional built-in transports.
 */
const matterTransportHandlers: Record<string, MatterTransportHandler> = {
  [ESPMatterTransportMode.matter_local]: matterLocalControlHandler,
  [ESPMatterTransportMode.matter_controller]: matterControllerControlHandler,
};

/**
 * Runs a Matter control request on one transport mode.
 *
 * Resolution order: `customTransportManagers[mode]` first (via base-SDK
 * `setParam` / `getParams`, same contract as `delegatedTransportHandler`),
 * then the built-in handler. Returns a read result or an `ESPAPIResponse`
 * for write/invoke. Throws `NODE_UNREACHABLE` when no handler is registered
 * for the mode, or propagates handler errors, so the caller can try the
 * next transport.
 */
async function tryTransport(
  node: ESPRMNode,
  input: MatterControlInput,
  transportMode: string,
  transportMetadata: Record<string, unknown>
): Promise<MatterControlResult> {
  const builtIn = matterTransportHandlers[transportMode];
  const custom = getCustomTransport(node, transportMode);

  if (!builtIn && !custom) {
    throwNodeUnreachable();
  }

  const request: MatterControlRequest = {
    ...input,
    transportMode,
    transportMetadata,
  };

  if (custom) {
    const payload = request as unknown as Record<string, unknown>;

    if (input.operation === MatterControlOperations.READ) {
      const result = await custom.getParams(payload, node);
      return result as MatterControlReadResult;
    }

    return custom.setParam(payload, node);
  }

  return builtIn!(node, request);
}

/**
 * Entry point for Matter cluster read, write, and invoke operations.
 *
 * Walks `node.transportOrder` (highest priority first) and uses only modes
 * present in `node.availableTransports`. On handler failure (including no
 * registered handler for a configured mode), falls back to the next available
 * transport. Returns a read result or an `ESPAPIResponse` for write/invoke.
 * Throws the last handler error when every attempted transport fails, or
 * `NODE_UNREACHABLE` when no transport is available or reachable.
 */
async function executeMatterControl(
  node: ESPRMNode,
  input: MatterControlInput
): Promise<MatterControlResult> {
  if (Object.keys(node.availableTransports).length === 0) {
    throwNodeUnreachable();
  }

  let lastError: unknown;

  for (const transportMode of node.transportOrder) {
    const config = node.availableTransports[transportMode];

    if (!config) {
      continue;
    }

    try {
      const result = await tryTransport(
        node,
        input,
        transportMode,
        config.metadata
      );

      return result;
    } catch (error) {
      lastError = error;
    }
  }

  if (lastError) {
    throw lastError;
  }

  throwNodeUnreachable();
}

export { executeMatterControl, matterTransportHandlers };

/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMBase, ESPRMNode, ESPRMAuth } from "@espressif/rainmaker-base-sdk";
import { ESPRMMatterNode } from "../ESPRMMatterNode";
import { MATTER_CONTROLLER_DEVICE_TYPE } from "./constants";
import { ESPRMMatterEventType } from "../types/subscription";

const KNOWN_CONTROLLERS_STORAGE_KEY = "espressif.matter.known_controllers";
const LOG_PREFIX = "[MatterController]";

/** Stored as `{ [groupId]: nodeId[] }` — each entry is group-scoped. */
type KnownControllersByGroup = Record<string, string[]>;

function getControllerNodeIds(
  nodes: (ESPRMNode | ESPRMMatterNode)[]
): string[] {
  return nodes
    .filter(
      (node) =>
        node instanceof ESPRMNode &&
        !!node.nodeConfig?.devices?.some(
          (device) => MATTER_CONTROLLER_DEVICE_TYPE.includes(device.type)
        )
    )
    .map((node) => node.id);
}

async function loadKnownControllersByGroup(): Promise<KnownControllersByGroup> {
  const raw = await ESPRMBase.ESPStorageAdapter.getItem(
    KNOWN_CONTROLLERS_STORAGE_KEY
  );
  if (!raw) {
    return {};
  }
  try {
    const parsed = JSON.parse(raw);
    // Migrate legacy flat `string[]` of nodeIds (no group association).
    if (Array.isArray(parsed)) {
      return {};
    }
    if (parsed && typeof parsed === "object") {
      return parsed as KnownControllersByGroup;
    }
    return {};
  } catch {
    return {};
  }
}

async function saveKnownControllersByGroup(
  known: KnownControllersByGroup
): Promise<void> {
  await ESPRMBase.ESPStorageAdapter.setItem(
    KNOWN_CONTROLLERS_STORAGE_KEY,
    JSON.stringify(known)
  );
}

export function syncMatterControllers(
  nodes: (ESPRMNode | ESPRMMatterNode)[],
  groupId: string
): void {
  if (!groupId) {
    return;
  }

  void (async () => {
    try {
      const storage = ESPRMBase.ESPStorageAdapter;
      if (!storage?.getItem || !storage?.setItem) {
        return;
      }

      const user = await new ESPRMAuth().getLoggedInUser();
      if (!user) {
        return;
      }

      const currentIds = getControllerNodeIds(nodes);
      const knownByGroup = await loadKnownControllersByGroup();
      const storedIds = knownByGroup[groupId] ?? [];
      const currentSet = new Set(currentIds);
      const foundIds: string[] = [];
      const lostIds: string[] = [];

      for (const nodeId of storedIds) {
        if (!currentSet.has(nodeId)) {
          lostIds.push(nodeId);
          user.trigger(ESPRMMatterEventType.matterControllerLost, {
            groupId,
            nodeId,
          });
        }
      }

      for (const nodeId of currentIds) {
        foundIds.push(nodeId);
        user.trigger(ESPRMMatterEventType.matterControllerFound, {
          groupId,
          nodeId,
        });
      }

      if (currentIds.length > 0) {
        knownByGroup[groupId] = currentIds;
      } else {
        delete knownByGroup[groupId];
      }
      await saveKnownControllersByGroup(knownByGroup);

      if (ESPRMBase.isLoggingEnabled && (foundIds.length || lostIds.length)) {
        console.log(LOG_PREFIX, "Controller sync updated", {
          groupId,
          found: foundIds,
          lost: lostIds,
        });
      }
    } catch (error) {
      if (ESPRMBase.isLoggingEnabled) {
        console.error(LOG_PREFIX, "Controller sync failed", {
          groupId,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }
  })();
}

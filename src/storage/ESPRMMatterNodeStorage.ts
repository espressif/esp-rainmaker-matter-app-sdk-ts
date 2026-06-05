/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMStorageAdapterInterface } from "@espressif/rainmaker-base-sdk";
import { ESPRMMatterStoredNodeRecord } from "../types/node/stored";

const MATTER_NODES_STORAGE_KEY = "espressif.matter.stored_nodes";

/**
 * Persists commissioned Matter node records via the injected storage adaptor.
 * This class can be used to store and retrieve commissioned Matter node records as the cached data for the node.
 * 
 * @example
 * const storage = new ESPRMMatterNodeStorage(new LocalStorageAdapter());
 * await storage.saveNode({ matterNodeId: "123", rainmakerNodeId: "456" });
 * const nodes = await storage.loadNodes();
 * console.log(nodes);
 * // [ESPRMMatterStoredNodeRecord]
 * await storage.removeNode("123");
 * const nodes = await storage.loadNodes();
 * console.log(nodes);
 * // []
 */
class ESPRMMatterNodeStorage {
  private readonly storage: ESPRMStorageAdapterInterface;

  /**
   * @param storage - Platform storage adaptor from SDK config
   */
  constructor(storage: ESPRMStorageAdapterInterface) {
    this.storage = storage;
  }

  /**
   * Saves or updates a commissioned Matter node record.
   * @param record - Node snapshot to persist
   */
  async saveNode(record: ESPRMMatterStoredNodeRecord): Promise<void> {
    const nodes = await this.loadNodes();
    const index = nodes.findIndex(
      (n) => n.matterNodeId === record.matterNodeId
    );
    if (index >= 0) {
      nodes[index] = record;
    } else {
      nodes.push(record);
    }
    await this.storage.setItem(
      MATTER_NODES_STORAGE_KEY,
      JSON.stringify(nodes)
    );
  }

  /**
   * Loads all persisted Matter node records.
   * @returns Array of stored node records
   */
  async loadNodes(): Promise<ESPRMMatterStoredNodeRecord[]> {
    const raw = await this.storage.getItem(MATTER_NODES_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    try {
      const parsed = JSON.parse(raw) as ESPRMMatterStoredNodeRecord[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  /**
   * Removes a node record by Matter node ID.
   * @param matterNodeId - Matter operational node ID
   */
  async removeNode(matterNodeId: string): Promise<void> {
    const nodes = await this.loadNodes();
    const filtered = nodes.filter((n) => n.matterNodeId !== matterNodeId);
    await this.storage.setItem(
      MATTER_NODES_STORAGE_KEY,
      JSON.stringify(filtered)
    );
  }
}

export { ESPRMMatterNodeStorage, MATTER_NODES_STORAGE_KEY };

/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMMatterMetadataInterface } from "./api";

/**
 * Persisted Matter node snapshot (commissioned node).
 */
interface ESPRMMatterStoredNodeRecord {
  matterNodeId: string;
  rainmakerNodeId?: string;
  fabricId?: string;
  deviceName?: string;
  matterMetadata?: ESPRMMatterMetadataInterface;
  commissionedAt?: number;
}

export { ESPRMMatterStoredNodeRecord };

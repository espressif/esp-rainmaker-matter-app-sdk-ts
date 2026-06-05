/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMNodeConfigInterface } from "@espressif/rainmaker-base-sdk";
import { ESPRMMatterNodeDataInterface } from "../../../types/io/output";

export type MatterNodeApiDetails = Record<string, any>;
export type { MatterClusterSide } from "../../../utils/constants";

export interface TransformedMatterNodeData extends ESPRMMatterNodeDataInterface {
  nodeConfig?: ESPRMNodeConfigInterface;
  tags?: string[];
  params?: Record<string, Record<string, unknown>>;
  matter_node_id?: string;
}

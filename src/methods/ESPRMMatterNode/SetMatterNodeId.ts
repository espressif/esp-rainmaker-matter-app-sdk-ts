/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMMatterNode } from "../../ESPRMMatterNode";

/**
 * Augments the ESPRMMatterNode class with the `setMatterNodeId` method.
 * This method sets the Matter Node ID typically obtained from the fabric's node list API.
 */
declare module "../../ESPRMMatterNode" {
  interface ESPRMMatterNode {
    /**
     * Sets the Matter Node ID.
     * This is typically obtained from the fabric's node list API.
     *
     * @param matterNodeId - The Matter Node ID (64-bit hex string).
     */
    setMatterNodeId(matterNodeId: string): void;
  }
}

ESPRMMatterNode.prototype.setMatterNodeId = function (
  matterNodeId: string
): void {
  this.matterNodeId = matterNodeId;
};

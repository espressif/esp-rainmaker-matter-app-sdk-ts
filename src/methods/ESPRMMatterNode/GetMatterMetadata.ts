/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMMatterNode } from "../../ESPRMMatterNode";
import { ESPRMMatterMetadataInterface } from "../../types/node/api";

/**
 * Augments the ESPRMMatterNode class with the `getMatterMetadata` method.
 */
declare module "../../ESPRMMatterNode" {
  interface ESPRMMatterNode {
    /**
     * Returns the raw Matter metadata payload from the RainMaker API (`metadata.Matter`).
     *
     * The metadata includes endpoint/cluster layout, device name, device type, and
     * flags such as `isRainmaker`. Use it to distinguish RainMaker-linked Matter nodes
     * from pure Matter nodes when choosing UX and confirmation behaviour.
     *
     * @returns The Matter metadata object, or `undefined` if the node has no Matter data.
     *
     * @example
     * ```typescript
     * const node = ESPRMMatterNode.fromMatterMetaData(nodeDetails);
     *
     * const metadata = await node.getMatterMetadata();
     * if (metadata?.isRainmaker === false) {
     *   // Pure Matter device — skip RainMaker-specific confirmation flows.
     * }
     *
     * console.log(metadata?.deviceName, metadata?.deviceType);
     * ```
     */
    getMatterMetadata(): Promise<ESPRMMatterMetadataInterface | undefined>;
  }
}

ESPRMMatterNode.prototype.getMatterMetadata =
  async function (): Promise<ESPRMMatterMetadataInterface | undefined> {
    return this.matterMetadata;
  };

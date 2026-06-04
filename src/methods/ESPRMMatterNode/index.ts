/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Side-effect imports that augment {@link ESPRMMatterNode} with Matter metadata
 * and cluster helper methods:
 *
 * - {@link ESPRMMatterNode.getMatterMetadata}
 * - {@link ESPRMMatterNode.getServerClusters}
 * - {@link ESPRMMatterNode.getClientClusters}
 * - {@link ESPRMMatterNode.hasCluster}
 * - {@link ESPRMMatterNode.getEndpointWithCluster}
 * - {@link ESPRMMatterNode.setMatterNodeId}
 *
 * Import the package entry point once so prototype methods are registered
 * (this happens automatically when importing from `@espressif/rainmaker-matter-sdk`):
 *
 * @example
 * ```typescript
 * import { ESPRMMatterNode } from "@espressif/rainmaker-matter-sdk";
 *
 * const node = ESPRMMatterNode.fromMatterMetaData(nodeDetails);
 * await node.hasCluster(6); // OnOff cluster
 * ```
 */
import "./GetMatterMetadata";
import "./GetServerClusters";
import "./GetClientClusters";
import "./HasCluster";
import "./GetEndpointWithCluster";
import "./SetMatterNodeId";

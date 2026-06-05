/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { isMatterNode } from "../../../utils/matterNodeUtils";
import { MatterTransformErrorCodes } from "../../../utils/constants";
import { failSafeBuildAll } from "../../../utils/failSafeBuild";

/**
 * Maps node details to the corresponding node type and transforms them
 * into node instances using the provided handlers.
 *
 * @param list - Raw `node_details` entries from the group or user API.
 * @param handlers - Matter and RainMaker mappers invoked per entry.
 * @returns Mapped node instances; failed entries are skipped.
 *
 * @example
 * ```typescript
 * const nodeDetailsList = [
 *   {
 *     node_id: "123",
 *     metadata: {...},
 *     is_matter: true,
 *     node_type: "pure_matter",
 *   },
 *   {
 *     id: "456",
 *     node_type: "rainmaker",
 *     node_config: {...}
 *   },
 * ];
 *
 * const nodes = mapNodeDetails(nodeDetailsList, {
 *   matter: (node) => ESPRMMatterNode.fromMatterMetaData(node),
 *   rainmaker: (node) => {
 *     const transformed = transformNodesResponse({ node_details: [node] }, true);
 *     return transformed.length > 0 ? new ESPRMNode(transformed[0]) : undefined;
 *   },
 * });
 * // [ESPRMMatterNode, ESPRMNode]
 * ```
 */
export function mapNodeDetails<T>(
  list: Record<string, unknown>[],
  handlers: {
    matter: (node: Record<string, unknown>) => T;
    rainmaker: (node: Record<string, unknown>) => T | undefined;
  }
): T[] {
  return failSafeBuildAll(
    MatterTransformErrorCodes.NODE_MAPPING_PARTIAL_FAILURE,
    list,
    (node) =>
      isMatterNode(node) ? handlers.matter(node) : handlers.rainmaker(node),
    (node) => ({
      nodeId: node?.node_id ?? node?.id,
      metadata: node,
    })
  );
}

export type { TransformedMatterNodeData } from "./types";
export { toRainmakerNode } from "./ProcessRainmaker";
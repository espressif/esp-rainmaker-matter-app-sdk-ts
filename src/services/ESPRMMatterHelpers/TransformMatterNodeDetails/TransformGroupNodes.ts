/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMNode, transformNodesResponse } from "@espressif/rainmaker-base-sdk";
import { ESPRMMatterNode } from "../../../ESPRMMatterNode";
import { mapNodeDetails } from "./TransformNode";
import { syncMatterControllers } from "../../../utils/processMatterController";


/** Builds {@link ESPRMNode} / {@link ESPRMMatterNode} instances from group API `node_details`.
 *
 * @param nodeDetailsList - The list of node details to transform.
 * @returns The list of transformed nodes.
 *
 * @example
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
 * const nodes = transformGroupNodes(nodeDetailsList, groupId);
 * console.log(nodes);
 * // [ESPRMMatterNode, ESPRMNode]
 *
 */
export function transformGroupNodes(
  nodeDetailsList: Record<string, unknown>[],
  groupId: string
): (ESPRMNode | ESPRMMatterNode)[] {
  const nodes = mapNodeDetails(nodeDetailsList, {
    matter: (node) => ESPRMMatterNode.fromMatterMetaData(node),
    rainmaker: (_node) => {
      const nodes = transformNodesResponse({ node_details: [_node] }, true);
      const node = nodes.length > 0 ? new ESPRMNode(nodes[0]) : undefined;
      if (!node) {
        return undefined;
      }
      // A RainMaker plus Matter node stays a RainMaker node; keep its cloud
      // Matter node id so every client can find it on the local network.
      if (typeof _node.matter_node_id === "string") {
        (node as ESPRMNode & { matterNodeId?: string }).matterNodeId =
          _node.matter_node_id;
      }
      return node;
    },
  });
  void syncMatterControllers(nodes, groupId);
  return nodes;
}

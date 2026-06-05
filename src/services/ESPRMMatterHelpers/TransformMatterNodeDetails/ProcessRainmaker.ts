/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  ESPRMBase,
  ESPTransportMode,
  ESPRMNodeConfigInterface,
  ESPRMNodeInterface,
  transformNodeConnectivityStatus,
  transformNodesResponse,
} from "@espressif/rainmaker-base-sdk";
import { MatterNodeApiDetails, TransformedMatterNodeData } from "./types";

function mapRainMakerNodeData(
  nodeDetails: MatterNodeApiDetails
): Omit<TransformedMatterNodeData, "nodeConfig"> {
  const nodeId = nodeDetails.node_id ?? nodeDetails.id;

  return {
    id: nodeId,
    node_id: nodeId,
    node_type: nodeDetails.node_type,
    is_matter: nodeDetails.is_matter,
    role: nodeDetails.role,
    primary: nodeDetails.primary,
    status: nodeDetails.status,
    metadata: nodeDetails.metadata,
    mapping_timestamp: nodeDetails.mapping_timestamp,
    params: nodeDetails.params,
    tags: nodeDetails.tags,
    matter_node_id: nodeDetails.matter_node_id,
  };
}

function toRainmakerNode(
  nodeDetails: MatterNodeApiDetails,
  nodeConfig?: ESPRMNodeConfigInterface
): ESPRMNodeInterface {
  const [baseNode] = transformNodesResponse({ node_details: [nodeDetails] }, true);

  if (baseNode) {
    return {
      ...baseNode,
      nodeConfig: nodeConfig ?? baseNode.nodeConfig,
    };
  }

  const nodeData = mapRainMakerNodeData(nodeDetails);

  return {
    id: nodeData.id,
    type: nodeData.node_type,
    isPrimaryUser: nodeData.primary,
    role: nodeData.role,
    metadata: nodeData.metadata,
    connectivityStatus: transformNodeConnectivityStatus(nodeData.status),
    nodeConfig,
    tags: nodeData.tags,
    transportOrder: ESPRMBase.transportOrder ?? [ESPTransportMode.cloud],
    availableTransports: {},
  };
}

export { mapRainMakerNodeData, toRainmakerNode };

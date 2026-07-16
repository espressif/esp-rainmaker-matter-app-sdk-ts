/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  APICallValidationErrorCodes,
  ErrorLabels,
  ESPBaseError,
  ESPRMNode,
  ESPTransportInterface,
} from "@espressif/rainmaker-base-sdk";
import { parseHexId } from "../services/ESPRMMatterHelpers/TransformMatterNodeDetails/MatterParamCommon";
import { ESPRMMatterEndpointInterface } from "../types/node";
import { ESPRMMatterMetadataInterface } from "../types/node/api";
import { ESPRMMatterNodeType } from "./constants";
import { matterControlErrorMessages } from "./error/errorMessages";

/**
 * Derives {@link ESPRMMatterNodeType} from RainMaker API node fields.
 *
 * A node is treated as pure Matter when `node_type` is `"pure_matter"` or when
 * `metadata.Matter.isRainmaker` is explicitly `false`.
 *
 * @param nodeType - Value of the API `node_type` field.
 * @param matterMeta - Parsed `metadata.Matter` payload.
 * @returns {@link ESPRMMatterNodeType.pureMatter} or {@link ESPRMMatterNodeType.rainmakerMatter}.
 */
function parseMatterNodeType(
  nodeType?: string,
  matterMeta?: ESPRMMatterMetadataInterface
): ESPRMMatterNodeType {
  if (nodeType === ESPRMMatterNodeType.pureMatter) {
    return ESPRMMatterNodeType.pureMatter;
  }

  if (matterMeta?.isRainmaker === false) {
    return ESPRMMatterNodeType.pureMatter;
  }

  return ESPRMMatterNodeType.rainmakerMatter;
}

/**
 * Returns whether API node details represent a pure Matter node.
 *
 * @param nodeDetails - Raw node details from the RainMaker API.
 * @returns `true` when `is_matter` is set and `node_type` is `"pure_matter"`.
 *
 * @example
 * ```typescript
 * if (isMatterNode(nodeDetails)) {
 *   const node = ESPRMMatterNode.fromMatterMetaData(nodeDetails);
 * }
 * ```
 */
function isMatterNode(nodeDetails: Record<string, unknown>): boolean {
  return (
    nodeDetails.is_matter === true &&
    nodeDetails.node_type === ESPRMMatterNodeType.pureMatter
  );
}

/**
 * Builds {@link ESPRMMatterEndpointInterface} summaries from `metadata.Matter`.
 *
 * Converts hex endpoint and cluster keys (e.g. `"0x1"`, `"0x6"`) into numeric IDs
 * and sorts endpoints by ID ascending.
 *
 * @param matterMeta - Parsed `metadata.Matter` payload.
 * @returns Sorted endpoint list, or an empty array when metadata has no endpoints.
 */
function buildMatterEndpoints(
  matterMeta?: ESPRMMatterMetadataInterface
): ESPRMMatterEndpointInterface[] {
  if (!matterMeta?.endpoints) {
    return [];
  }

  const endpoints: ESPRMMatterEndpointInterface[] = [];

  for (const [endpointKey, endpointData] of Object.entries(matterMeta.endpoints)) {
    const endpointId = parseHexId(endpointKey);
    if (endpointId === undefined) {
      continue;
    }

    const serverClusters = Object.keys(endpointData?.clusters?.servers ?? {})
      .map((key) => parseHexId(key))
      .filter((id): id is number => id !== undefined);
    const clientClusters = Object.keys(endpointData?.clusters?.clients ?? {})
      .map((key) => parseHexId(key))
      .filter((id): id is number => id !== undefined);

    endpoints.push({
      endpointId,
      serverClusters,
      clientClusters,
      deviceType: endpointId === 1 ? matterMeta.deviceType : undefined,
    });
  }

  return endpoints.sort((left, right) => left.endpointId - right.endpointId);
}

function throwNodeUnreachable(): never {
  throw new ESPBaseError(
    ErrorLabels.ESPAPICallValidationError,
    APICallValidationErrorCodes.NODE_UNREACHABLE,
    {
      [APICallValidationErrorCodes.NODE_UNREACHABLE]:
        matterControlErrorMessages.NODE_UNREACHABLE,
    }
  );
}

function getCustomTransport(
  node: ESPRMNode,
  transportMode: string
): ESPTransportInterface | undefined {
  return node.customTransportManagers?.[transportMode];
}

export {
  isMatterNode,
  buildMatterEndpoints,
  parseMatterNodeType,
  throwNodeUnreachable,
  getCustomTransport,
};

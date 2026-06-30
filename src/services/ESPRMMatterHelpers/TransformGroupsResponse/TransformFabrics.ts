/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMGroupInterface } from "@espressif/rainmaker-base-sdk";
import { ESPRMFabricInterface } from "../../../types/fabric";
import { transformGroupNodes } from "../TransformMatterNodeDetails";
import { toFabricDetails } from "./TransformFabricDetails";

function toGroupNodeDetails(
  group: Record<string, unknown>
): ESPRMGroupInterface["nodeDetails"] {
  const nodeDetails = transformGroupNodes(
    (group.node_details as Record<string, unknown>[]) ?? [],
    group.group_id as string
  );

  return nodeDetails.length > 0 ? nodeDetails : undefined;
}

function toFabricData(group: Record<string, unknown>): ESPRMFabricInterface {
  return {
    id: group.group_id as string,
    name: group.group_name as string,
    isPrimaryUser: group.primary as boolean | undefined,
    totalNodes: group.total as number | undefined,
    parentGroupId: group.parent_group_id as string | undefined,
    type: group.type as string | undefined,
    mutuallyExclusive: group.mutually_exclusive as boolean | undefined,
    nodes: group.nodes as string[] | undefined,
    description: group.description as string | undefined,
    metadata: (group.group_metadata ?? group.metadata) as
      | Record<string, unknown>
      | undefined,
    customData: group.custom_data as Record<string, unknown> | undefined,
    isMatter: group.is_matter as boolean | undefined,
    fabricId: group.fabric_id as string | undefined,
    subGroups: group.sub_groups
      ? transformFabrics(group.sub_groups as Record<string, unknown>[])
      : undefined,
    nodeDetails: group.node_details ? toGroupNodeDetails(group) : undefined,
    fabricDetails: toFabricDetails(
      group.fabric_details as Record<string, unknown> | undefined
    ),
  };
}

/** Transforms Matter fabric API payloads. */
function transformFabrics(
  groups?: Record<string, unknown>[]
): ESPRMFabricInterface[] {
  if (!groups?.length) {
    return [];
  }

  return groups.map((group) => toFabricData(group));
}

export { toGroupNodeDetails, toFabricData, transformFabrics };

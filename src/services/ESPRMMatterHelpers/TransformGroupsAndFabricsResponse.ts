/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMGroupInterface } from "@espressif/rainmaker-base-sdk";
import { ESPRMFabricInterface } from "../../types/matter";

/**
 * Transforms raw API response data for groups and fabrics into properly typed interfaces.
 * Converts snake_case API fields to camelCase TypeScript interface properties and
 * distinguishes between regular groups and Matter fabrics based on fabric-specific data.
 *
 * @param groups - Optional array of raw group/fabric objects from the API response
 * @param groups[].group_id - The unique identifier of the group
 * @param groups[].group_name - The display name of the group
 * @param groups[].primary - Boolean indicating if the current user is the primary user
 * @param groups[].total - Total number of nodes in the group
 * @param groups[].parent_group_id - ID of the parent group (for subgroups)
 * @param groups[].type - Type of the group
 * @param groups[].mutually_exclusive - Boolean indicating if the group is mutually exclusive
 * @param groups[].nodes - Array of node IDs in the group
 * @param groups[].sub_groups - Array of child groups (recursive structure)
 * @param groups[].description - Optional description of the group
 * @param groups[].group_metadata - Optional metadata for the group
 * @param groups[].custom_data - Optional custom data following ThingShadow JSON rules
 * @param groups[].is_matter - Boolean indicating if this is a Matter-enabled group
 * @param groups[].fabric_id - Fabric ID (for Fabric groups)
 * @param groups[].fabric_details - Fabric-specific fabric details (for Fabric)
 * @param groups[].node_details - Fabric-specific node details (for Fabric)
 * @returns Array of transformed group and fabric objects with proper TypeScript interfaces
 */
function transformGroupsAndFabricsResponse(
  groups?: Record<string, any>[]
): (ESPRMGroupInterface | ESPRMFabricInterface)[] {
  let transformedGroupsAndFabricsResponse:
    | (ESPRMGroupInterface | ESPRMFabricInterface)[]
    | undefined = undefined;

  // Transform each group/fabric from the raw API response
  // Map the snake_case API fields to camelCase TypeScript interface properties
  transformedGroupsAndFabricsResponse = groups?.map((group) => {
    // Create base group object with common properties
    // This handles the field mapping from API response to TypeScript interface
    const baseGroup = {
      id: group.group_id,
      name: group.group_name,
      isPrimaryUser: group.primary,
      totalNodes: group.total,
      parentGroupId: group.parent_group_id,
      type: group.type,
      mutuallyExclusive: group.mutually_exclusive,
      nodes: group.nodes,
      subGroups: group.sub_groups
        ? transformGroupsAndFabricsResponse(group.sub_groups)
        : undefined,
      description: group.description,
      metadata: group.group_metadata,
      customData: group.custom_data,
      isMatter: group.is_matter,
      fabricId: group.fabric_id,
    };

    // Check if this group has Matter fabric-specific data
    if (group.fabric_details || group.node_details) {
      // Transform fabric details
      const transformedFabricDetails = group.fabric_details
        ? {
            rootCa: group.fabric_details.root_ca,
            groupCatIdAdmin: group.fabric_details.group_cat_id_admin,
            groupCatIdOperate: group.fabric_details.group_cat_id_operate,
            matterUserId: group.fabric_details.matter_user_id,
            userCatId: group.fabric_details.user_cat_id,
            ipk: group.fabric_details.ipk,
          }
        : undefined;

      return {
        ...baseGroup,
        fabricDetails: transformedFabricDetails,
        nodeDetails: group.node_details,
      } as ESPRMFabricInterface;
    }

    return baseGroup as ESPRMGroupInterface;
  });

  // Return the transformed array or empty array if no groups provided
  // This ensures the function always returns a valid array
  return transformedGroupsAndFabricsResponse || [];
}

export { transformGroupsAndFabricsResponse };

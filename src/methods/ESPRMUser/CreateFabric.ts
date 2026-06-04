/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  ESPRMUser,
  ESPRMAPIManager,
  APIEndpoints,
  HTTPMethods,
  ESPRMGroupInterface,
} from "@espressif/rainmaker-base-sdk";
import { ESPRMFabric } from "../../ESPRMFabric";
import {
  CreateFabricRequest,
  CreateFabricAPIResponse,
} from "../../types/io/input";

/**
 * Augments the ESPRMUser class with the `createFabric` method to create new Matter fabrics.
 * This module extension adds the ability to create Matter-enabled groups with all necessary
 * Matter-specific credentials and configuration.
 */
declare module "@espressif/rainmaker-base-sdk/ESPRMUser" {
  interface ESPRMUser {
    /**
     * Creates a new Matter fabric with the given group information.
     * This method creates a root-level group specifically configured to support Matter devices
     * and provisioning. The group will be assigned Matter-specific credentials like Fabric ID,
     * IPK, and certificates for secure device communication.
     *
     * @param groupInfo - The group information for creating the Matter fabric
     * @param groupInfo.name - Name of the Matter fabric (required)
     * @param groupInfo.nodeIds - Optional array of node IDs to include in the group
     * @param groupInfo.description - Optional description for the fabric
     * @param groupInfo.type - Optional type of the group
     * @param groupInfo.customData - Optional custom metadata following ThingShadow JSON rules
     * @param groupInfo.mutuallyExclusive - Optional boolean indicating if the group is mutually exclusive
     * @param groupInfo.metadata - Optional group metadata to be stored with the fabric
     * @returns A promise that resolves to a fully populated ESPRMFabric instance
     * @throws ESPRMError if the fabric creation fails or group name already exists
     */
    createFabric(groupInfo: CreateFabricRequest): Promise<ESPRMFabric>;
  }
}

ESPRMUser.prototype.createFabric = async function (
  createGroupRequestParams: CreateFabricRequest
): Promise<ESPRMFabric> {
  const requestData = createRequestData({
    ...createGroupRequestParams,
    isMatter: true,
  });

  // Configure the API request for creating the Matter fabric
  const requestConfig = {
    url: APIEndpoints.USER_GROUP,
    method: HTTPMethods.POST,
    data: requestData,
  };

  const responseData: CreateFabricAPIResponse =
    await ESPRMAPIManager.authorizeRequest(requestConfig);

  // Create base group instance with explicit property mapping
  const groupInfoWithId: ESPRMGroupInterface = {
    id: responseData.group_id,
    name: createGroupRequestParams.name,
    isMatter: true,
    fabricId: responseData.fabric_id,
    nodes: createGroupRequestParams.nodeIds,
    description: createGroupRequestParams.description,
    type: createGroupRequestParams.type,
    customData: createGroupRequestParams.customData,
    mutuallyExclusive: createGroupRequestParams.mutuallyExclusive,
    metadata: createGroupRequestParams.metadata,
  };

  // Create Matter fabric instance
  const fabricInstance = new ESPRMFabric(groupInfoWithId);

  return fabricInstance;
};

/**
 * Utility function to create the request data for the Fabric creation API.
 * It handles all optional parameters and ensures they are only included when provided.
 *
 * @param createGroupRequestParams - The group creation parameters with Matter flag
 * @param createGroupRequestParams.name - Name of the Fabric
 * @param createGroupRequestParams.isMatter - Always true for Fabric creation
 * @param createGroupRequestParams.nodeIds - Optional array of node IDs to include
 * @param createGroupRequestParams.description - Optional description for the Fabric
 * @param createGroupRequestParams.type - Optional type of the group
 * @param createGroupRequestParams.customData - Optional custom metadata
 * @param createGroupRequestParams.mutuallyExclusive - Optional mutual exclusivity flag
 * @param createGroupRequestParams.metadata - Optional group metadata
 * @returns A record containing the API request parameters with proper field mapping
 */
function createRequestData(
  createGroupRequestParams: CreateFabricRequest & { isMatter: boolean }
): Record<string, any> {
  return {
    group_name: createGroupRequestParams.name,
    is_matter: createGroupRequestParams.isMatter,
    ...(createGroupRequestParams.nodeIds !== undefined && {
      nodes: createGroupRequestParams.nodeIds,
    }),
    ...(createGroupRequestParams.description !== undefined && {
      description: createGroupRequestParams.description,
    }),
    ...(createGroupRequestParams.customData !== undefined && {
      custom_data: createGroupRequestParams.customData,
    }),
    ...(createGroupRequestParams.type !== undefined && {
      type: createGroupRequestParams.type,
    }),
    ...(createGroupRequestParams.mutuallyExclusive !== undefined && {
      mutually_exclusive: createGroupRequestParams.mutuallyExclusive,
    }),
    ...(createGroupRequestParams.metadata !== undefined && {
      group_metadata: createGroupRequestParams.metadata,
    }),
  };
}

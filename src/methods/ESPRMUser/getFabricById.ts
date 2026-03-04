/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMUser } from "@espressif/rainmaker-base-sdk";
import { ESPRMFabric } from "../../ESPRMFabric";
import {
  ESPRMAPIManager,
  APIEndpoints,
  HTTPMethods,
} from "@espressif/rainmaker-base-sdk";
import { transformGroupsAndFabricsResponse } from "../../services/ESPRMMatterHelpers/TransformGroupsAndFabricsResponse";
import { ESPRMGetFabricByIdRequestParams } from "../../types/input";
import { ESPRMMatterValidationError } from "../../utils/error/ESPRMMatterValidationError";
import { ESPRMMatterFabricError } from "../../utils/error/ESPRMMatterFabricError";
import {
  MatterFabricErrorCodes,
  MatterValidationErrorCodes,
} from "../../utils/constants";

/**
 * Augments the ESPRMUser class with the `getFabricById` method to retrieve a Fabric by its ID.
 * This module extension adds the ability to fetch a specific Matter fabric using its unique identifier.
 */
declare module "@espressif/rainmaker-base-sdk/ESPRMUser" {
  interface ESPRMUser {
    /**
     * Retrieves a Fabric by its unique identifier.
     * This method fetches a specific Matter fabric with all its details including fabric information,
     * node lists, and other associated data based on the provided request parameters.
     *
     * @param getFabricByIdRequestParams - Required parameters to identify and customise the Fabric retrieval
     * @param getFabricByIdRequestParams.id - The unique identifier of the Matter fabric to retrieve (required)
     * @param getFabricByIdRequestParams.isMatter - Filter to ensure only Matter-enabled groups are returned (default: undefined)
     * @param getFabricByIdRequestParams.withNodeList - Whether to include node lists in the response (default: false)
     * @param getFabricByIdRequestParams.withSubGroups - Whether to include subgroups in the response (default: false)
     * @param getFabricByIdRequestParams.withNodeDetails - Whether to include detailed node information (default: false)
     * @param getFabricByIdRequestParams.withMatterNodeList - Whether to include Matter node lists (default: false)
     * @param getFabricByIdRequestParams.withFabricDetails - Whether to include detailed fabric information (default: false)
     * @returns A promise that resolves to an instance of `ESPRMFabric` with all requested details
     * @throws ESPValidationError if the group ID is missing or the Matter fabric is not found
     */
    getFabricById(
      getFabricByIdRequestParams: ESPRMGetFabricByIdRequestParams
    ): Promise<ESPRMFabric>;
  }
}

ESPRMUser.prototype.getFabricById = async function (
  getFabricByIdRequestParams: ESPRMGetFabricByIdRequestParams
): Promise<ESPRMFabric> {
  if (!getFabricByIdRequestParams.id) {
    throw new ESPRMMatterValidationError(
      MatterValidationErrorCodes.MISSING_GROUP_ID
    );
  }

  const requestData = createRequestData(getFabricByIdRequestParams);

  const requestConfig = {
    url: APIEndpoints.USER_GROUP,
    method: HTTPMethods.GET,
    params: requestData,
  };

  const response = await ESPRMAPIManager.authorizeRequest(requestConfig);

  // Transform the raw API response into the expected format
  const transformedFabricInfo = transformGroupsAndFabricsResponse(
    response.groups
  );

  // Check if any fabric was found with the given ID
  if (transformedFabricInfo.length === 0) {
    throw new ESPRMMatterFabricError(MatterFabricErrorCodes.FABRIC_NOT_FOUND);
  }

  // Ensure the found group is a Matter fabric
  const fabricData = transformedFabricInfo[0];
  if (!fabricData.isMatter) {
    throw new ESPRMMatterFabricError(
      MatterFabricErrorCodes.INVALID_FABRIC_CONFIG
    );
  }

  const matterFabricInstance = new ESPRMFabric(fabricData);

  return matterFabricInstance;
};

/**
 * Creates request parameters for the getFabricById API call.
 * This helper function constructs the query parameters based on the provided request options
 * and the Matter fabric ID. It handles all the filtering and customization logic for
 * retrieving a specific Fabric with its associated data.
 *
 * @param getFabricByIdRequestParams - Required request parameters containing the fabric ID and filtering options
 * @param getFabricByIdRequestParams.id - The unique identifier of the Matter fabric to retrieve
 * @param getFabricByIdRequestParams.isMatter - Filter to ensure only Matter-enabled groups are returned
 * @param getFabricByIdRequestParams.withFabricDetails - Whether to include detailed fabric information
 * @param getFabricByIdRequestParams.withNodeList - Whether to include node lists in the response
 * @param getFabricByIdRequestParams.withSubGroups - Whether to include subgroups in the response
 * @param getFabricByIdRequestParams.withNodeDetails - Whether to include detailed node information
 * @param getFabricByIdRequestParams.withMatterNodeList - Whether to include Matter node lists
 * @returns A record containing the API request parameters
 */
function createRequestData(
  getFabricByIdRequestParams: ESPRMGetFabricByIdRequestParams
): Record<string, any> {
  return {
    group_id: getFabricByIdRequestParams.id,
    ...(getFabricByIdRequestParams.isMatter !== undefined && {
      is_matter: getFabricByIdRequestParams.isMatter,
    }),
    ...(getFabricByIdRequestParams.withFabricDetails !== undefined && {
      fabric_details: getFabricByIdRequestParams.withFabricDetails,
    }),
    ...(getFabricByIdRequestParams.withNodeList !== undefined && {
      node_list: getFabricByIdRequestParams.withNodeList,
    }),
    ...(getFabricByIdRequestParams.withSubGroups !== undefined && {
      sub_groups: getFabricByIdRequestParams.withSubGroups,
    }),
    ...(getFabricByIdRequestParams.withNodeDetails !== undefined && {
      node_details: getFabricByIdRequestParams.withNodeDetails,
    }),
    ...(getFabricByIdRequestParams.withMatterNodeList !== undefined && {
      matter_node_list: getFabricByIdRequestParams.withMatterNodeList,
    }),
  };
}

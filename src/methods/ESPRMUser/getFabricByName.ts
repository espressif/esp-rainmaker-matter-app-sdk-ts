/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  APIEndpoints,
  ESPRMAPIManager,
  ESPRMUser,
  HTTPMethods,
} from "@espressif/rainmaker-base-sdk";
import { ESPRMFabric } from "../../ESPRMFabric";
import { transformGroupsAndFabricsResponse } from "../../services/ESPRMMatterHelpers/TransformGroupsAndFabricsResponse";
import { ESPRMGetFabricByNameRequestParams } from "../../types/input";
import { ESPRMFabricInterface } from "../../types/matter";
import {
  ESPRMMatterValidationError,
  ESPRMMatterFabricError,
  MatterFabricErrorCodes,
  MatterValidationErrorCodes,
} from "../../utils/export";

/**
 * Augments the ESPRMUser class with the `getFabricByName` method to retrieve a Fabric by its name.
 * This module extension adds the ability to fetch a specific Matter fabric using its group name.
 */
declare module "@espressif/rainmaker-base-sdk/ESPRMUser" {
  interface ESPRMUser {
    /**
     * Retrieves a Fabric by its group name.
     * This method fetches a specific Matter fabric with all its details including fabric information,
     * node lists, and other associated data based on the provided request parameters.
     *
     * @param getFabricByNameRequestParams - Required parameters to identify and customise the Fabric retrieval
     * @param getFabricByNameRequestParams.name - The name of the Matter fabric to retrieve (required)
     * @param getFabricByNameRequestParams.withNodeList - Whether to include node lists in the response (default: false)
     * @param getFabricByNameRequestParams.withSubGroups - Whether to include subgroups in the response (default: false)
     * @param getFabricByNameRequestParams.withNodeDetails - Whether to include detailed node information (default: false)
     * @param getFabricByNameRequestParams.withMatterNodeList - Whether to include Matter node lists (default: false)
     * @returns A promise that resolves to an instance of `ESPRMFabric` with all requested details
     * @throws ESPValidationError if the fabric name is missing or the Matter fabric is not found
     */
    getFabricByName(
      getFabricByNameRequestParams: ESPRMGetFabricByNameRequestParams
    ): Promise<ESPRMFabric>;
  }
}

ESPRMUser.prototype.getFabricByName = async function (
  getFabricByNameRequestParams: ESPRMGetFabricByNameRequestParams
): Promise<ESPRMFabric> {
  if (!getFabricByNameRequestParams.name) {
    throw new ESPRMMatterValidationError(
      MatterValidationErrorCodes.MISSING_FABRIC_NAME
    );
  }

  const requestData = createRequestData(getFabricByNameRequestParams);

  const requestConfig = {
    url: APIEndpoints.USER_GROUP,
    method: HTTPMethods.GET,
    params: requestData,
  };

  const response = await ESPRMAPIManager.authorizeRequest(requestConfig);

  // Handle the response structure - API returns an array with groups inside
  const groupsData = response[0]?.groups;
  const transformedFabricInfo = transformGroupsAndFabricsResponse(groupsData);

  // Check if any fabric was found with the given name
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

  const matterFabricInstance = new ESPRMFabric(
    fabricData as ESPRMFabricInterface
  );

  return matterFabricInstance;
};

/**
 * Creates request parameters for the getFabricByName API call.
 * This helper function constructs the query parameters based on the provided request options
 * and the Fabric name. It handles all the filtering and customization logic for
 * retrieving a specific Matter fabric with its associated data.
 *
 * @param getFabricByNameRequestParams - Required request parameters containing the fabric name and filtering options
 * @param getFabricByNameRequestParams.name - The name of the Matter fabric to retrieve
 * @param getFabricByNameRequestParams.isMatter - Filter to include only Matter-enabled groups
 * @param getFabricByNameRequestParams.withFabricDetails - Whether to include detailed fabric information
 * @param getFabricByNameRequestParams.withNodeList - Whether to include node lists in the response
 * @param getFabricByNameRequestParams.withSubGroups - Whether to include subgroups in the response
 * @param getFabricByNameRequestParams.withNodeDetails - Whether to include detailed node information
 * @param getFabricByNameRequestParams.withMatterNodeList - Whether to include Matter node lists
 * @returns A record containing the API request parameters
 */
function createRequestData(
  getFabricByNameRequestParams: ESPRMGetFabricByNameRequestParams
): Record<string, any> {
  return {
    group_name: getFabricByNameRequestParams.name,
    ...(getFabricByNameRequestParams.isMatter !== undefined && {
      is_matter: getFabricByNameRequestParams.isMatter,
    }),
    ...(getFabricByNameRequestParams.withFabricDetails !== undefined && {
      fabric_details: getFabricByNameRequestParams.withFabricDetails,
    }),
    ...(getFabricByNameRequestParams.withNodeList !== undefined && {
      node_list: getFabricByNameRequestParams.withNodeList,
    }),
    ...(getFabricByNameRequestParams.withSubGroups !== undefined && {
      sub_groups: getFabricByNameRequestParams.withSubGroups,
    }),
    ...(getFabricByNameRequestParams.withNodeDetails !== undefined && {
      node_details: getFabricByNameRequestParams.withNodeDetails,
    }),
    ...(getFabricByNameRequestParams.withMatterNodeList !== undefined && {
      matter_node_list: getFabricByNameRequestParams.withMatterNodeList,
    }),
  };
}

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
  ESPRMGroup,
  ESPRMGroupInterface,
} from "@espressif/rainmaker-base-sdk";
import { ESPRMFabric } from "../../ESPRMFabric";
import { ESPRMPaginatedGroupsAndFabricsResponse } from "../../types/output";
import { ESPRMGetGroupsAndFabricsRequest } from "../../types/input";
import { ESPRMFabricInterface } from "../../types/matter";
import { transformGroupsAndFabricsResponse } from "../../services/ESPRMMatterHelpers/TransformGroupsAndFabricsResponse";

/**
 * Augments the ESPRMUser class with the `getGroupsAndFabrics` method.
 */
declare module "@espressif/rainmaker-base-sdk/ESPRMUser" {
  interface ESPRMUser {
    /**
     * Retrieves all groups and Fabric associated with the authenticated user.
     * Returns a paginated response containing both regular groups and Fabric.
     *
     * @param request - Optional request parameters to customise the response
     * @returns A promise that resolves to a paginated response containing groups and Fabric
     * @throws ESPValidationError if the user is not authenticated or API request fails
     */
    getGroupsAndFabrics(
      request?: ESPRMGetGroupsAndFabricsRequest
    ): Promise<ESPRMPaginatedGroupsAndFabricsResponse>;
  }
}

ESPRMUser.prototype.getGroupsAndFabrics = async function (
  request?: ESPRMGetGroupsAndFabricsRequest
): Promise<ESPRMPaginatedGroupsAndFabricsResponse> {
  let nextId: string | null = null;

  const fetchGroupsAndFabrics = async (
    nextIdParam?: string
  ): Promise<ESPRMPaginatedGroupsAndFabricsResponse> => {
    const requestParams = createRequestData(request, nextIdParam);

    const requestConfig = {
      url: APIEndpoints.USER_GROUP,
      method: HTTPMethods.GET,
      params: requestParams,
    };

    const response = await ESPRMAPIManager.authorizeRequest(requestConfig);

    const list: ESPRMGroupInterface[] = transformGroupsAndFabricsResponse(
      response.groups
    );

    const groups: ESPRMGroup[] = [];
    const fabrics: ESPRMFabric[] = [];

    list.forEach((group) => {
      if (group.isMatter) {
        fabrics.push(new ESPRMFabric(group as ESPRMFabricInterface));
      } else {
        groups.push(new ESPRMGroup(group as ESPRMGroupInterface));
      }
    });

    nextId = response.next_id || null;

    const responseData: ESPRMPaginatedGroupsAndFabricsResponse = {
      groups: groups,
      fabrics: fabrics,
      hasNext: !!nextId,
    };

    if (nextId) {
      responseData.fetchNext = async () => {
        return fetchGroupsAndFabrics(nextId ?? undefined);
      };
    }

    return responseData;
  };

  const response: ESPRMPaginatedGroupsAndFabricsResponse =
    await fetchGroupsAndFabrics();

  return response;
};

/**
 * Creates request parameters for the getGroupsAndFabrics API call.
 * This helper function constructs the query parameters based on the provided request options
 * and pagination parameters.
 *
 * @param request - Optional request parameters containing filtering and pagination options
 * @param request.withNodeList - Whether to include node lists in the response
 * @param request.withFabricDetails - Whether to include detailed fabric information
 * @param request.resultCount - Number of records to return per page
 * @param nextIdParam - Optional next ID for pagination (used for subsequent pages)
 * @returns A record containing the API request parameters
 */
function createRequestData(
  request?: ESPRMGetGroupsAndFabricsRequest,
  nextIdParam?: string
): Record<string, any> {
  return {
    ...(request?.withNodeList && { node_list: true }),
    ...(request?.withFabricDetails && { fabric_details: true }),
    ...(request?.isMatter && { is_matter: true }),
    ...(request?.resultCount && { num_records: request.resultCount }),
    ...(nextIdParam && { start_id: nextIdParam }),
  };
}

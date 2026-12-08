/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  ESPRMUser,
  ESPRMAPIManager,
  APIEndpoints,
  HTTPMethods,
  ESPRMGroup,
  ESPPaginatedGroupsResponse,
} from "@espressif/rainmaker-base-sdk";
import { ESPRMGetGroupsRequestParams } from "../../types/io/input";
import { transformGroupInstance } from "../../services/ESPRMMatterHelpers";
import { registerMatterNodes } from "../../services/ESPRMMatterHelpers/MatterNodeRegistry";
import { processGroupParams } from "../../utils/groupRequestParams";
import { ESPRMFabric } from "../../ESPRMFabric";

declare module "@espressif/rainmaker-base-sdk/ESPRMUser" {
  interface ESPRMUser {
    /**
     * Retrieves groups for the authenticated user with optional Matter fabric filters.
     *
     * @param getGroupsRequestParams - Optional filters and pagination options
     * @param getGroupsRequestParams.fabricOnly - When true, returns only Matter fabric groups
     * @param getGroupsRequestParams.withFabricDetails - Include Matter fabric credentials
     * @param getGroupsRequestParams.withNodeDetails - Include node details (Matter + RainMaker)
     * @returns Paginated groups; Matter fabric groups are returned as {@link ESPRMFabric}
     */
    getGroups(
      getGroupsRequestParams?: ESPRMGetGroupsRequestParams
    ): Promise<ESPPaginatedGroupsResponse>;
  }
}

async function fetchGroupsPage(
  getGroupsRequestParams?: ESPRMGetGroupsRequestParams,
  nextIdParam?: string
): Promise<ESPPaginatedGroupsResponse> {
  const response = await ESPRMAPIManager.authorizeRequest({
    url: APIEndpoints.USER_GROUP,
    method: HTTPMethods.GET,
    params: processGroupParams(getGroupsRequestParams, nextIdParam),
  });

  const rawGroups: Record<string, unknown>[] = response.groups ?? [];
  const groups = rawGroups
    .filter(
      (rawGroup) =>
        !getGroupsRequestParams?.fabricOnly || rawGroup.is_matter === true
    )
    .map(transformGroupInstance);

  groups.forEach((group) => {
    if (group instanceof ESPRMFabric) {
      registerMatterNodes(group.nodeDetails);
    }
  });

  const nextId = response.next_id || null;

  return {
    groups: groups as ESPRMGroup[],
    hasNext: !!nextId,
    ...(nextId && {
      fetchNext: () => fetchGroupsPage(getGroupsRequestParams, nextId),
    }),
  };
}

ESPRMUser.prototype.getGroups = async function (
  getGroupsRequestParams?: ESPRMGetGroupsRequestParams
): Promise<ESPPaginatedGroupsResponse> {
  return fetchGroupsPage(getGroupsRequestParams);
};

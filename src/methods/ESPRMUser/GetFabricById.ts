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
} from "@espressif/rainmaker-base-sdk";
import { ESPRMFabric } from "../../ESPRMFabric";
import { ESPRMGetFabricByIdRequestParams } from "../../types/io/input";
import { transformGroupInstance } from "../../services/ESPRMMatterHelpers";
import { registerMatterNodes } from "../../services/ESPRMMatterHelpers/MatterNodeRegistry";
import { parseGroupQueryParams } from "../../utils/groupRequestParams";
import { ESPRMMatterFabricError } from "../../utils/error/ESPRMMatterFabricError";
import { ESPRMMatterValidationError } from "../../utils/error/ESPRMMatterValidationError";
import {
  MatterFabricErrorCodes,
  MatterValidationErrorCodes,
} from "../../utils/constants";

declare module "@espressif/rainmaker-base-sdk/ESPRMUser" {
  interface ESPRMUser {
    /**
     * Fetches a single Matter fabric by its RainMaker group ID.
     *
     * Uses the groups API with `fabricOnly` semantics (`is_matter: true`) so only
     * Matter fabric groups are returned. Pass optional query flags to include
     * fabric credentials, node lists, or node details in the response.
     *
     * @param fabricGroupId - RainMaker group ID of the Matter fabric
     * @param requestParams - Optional query options (e.g. `withFabricDetails`)
     * @returns The matching {@link ESPRMFabric}
     * @throws {@link ESPRMMatterValidationError} When `fabricGroupId` is empty
     * @throws {@link ESPRMMatterFabricError} When no Matter fabric exists for the ID
     */
    getFabricById(
      fabricGroupId: string,
      requestParams?: ESPRMGetFabricByIdRequestParams
    ): Promise<ESPRMFabric>;
  }
}

ESPRMUser.prototype.getFabricById = async function (
  fabricGroupId: string,
  requestParams?: ESPRMGetFabricByIdRequestParams
): Promise<ESPRMFabric> {
  if (!fabricGroupId?.trim()) {
    throw new ESPRMMatterValidationError(
      MatterValidationErrorCodes.MISSING_GROUP_ID
    );
  }

  const response = await ESPRMAPIManager.authorizeRequest({
    url: APIEndpoints.USER_GROUP,
    method: HTTPMethods.GET,
    params: {
      group_id: fabricGroupId,
      is_matter: true,
      ...parseGroupQueryParams(requestParams),
    },
  });

  const rawGroup = response.groups?.[0] as Record<string, unknown> | undefined;

  if (!rawGroup?.is_matter) {
    throw new ESPRMMatterFabricError(MatterFabricErrorCodes.FABRIC_NOT_FOUND);
  }

  const fabric = transformGroupInstance(rawGroup);

  if (!(fabric instanceof ESPRMFabric)) {
    throw new ESPRMMatterFabricError(MatterFabricErrorCodes.FABRIC_NOT_FOUND);
  }

  registerMatterNodes(fabric.nodeDetails);

  return fabric;
};

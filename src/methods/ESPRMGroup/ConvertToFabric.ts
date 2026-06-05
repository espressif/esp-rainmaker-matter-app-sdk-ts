/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  ESPRMGroup,
  ESPRMAPIManager,
  APIEndpoints,
  HTTPMethods,
} from "@espressif/rainmaker-base-sdk";
import { ESPRMFabric } from "../../ESPRMFabric";
import { ESPRMMatterFabricError } from "../../utils/error/ESPRMMatterFabricError";
import { MatterFabricErrorCodes } from "../../utils/constants";

declare module "@espressif/rainmaker-base-sdk/ESPRMGroup" {
  interface ESPRMGroup {
    /**
     * Converts an existing RainMaker group into a Matter fabric.
     *
     * @returns A fully populated {@link ESPRMFabric} instance
     * @throws ESPRMMatterFabricError if the group is already a Matter fabric
     *
     * @example
     * const { groups } = await user.getGroups();
     * const group = groups.find((entry) => entry.id === "1234567890");
     * const fabric = await group?.convertToFabric();
     */
    convertToFabric(): Promise<ESPRMFabric>;
  }
}

ESPRMGroup.prototype.convertToFabric = async function (): Promise<ESPRMFabric> {
  if (this.isMatter) {
    throw new ESPRMMatterFabricError(
      MatterFabricErrorCodes.FABRIC_CONVERSION_FAILED
    );
  }

  const requestConfig = {
    url: APIEndpoints.USER_GROUP,
    method: HTTPMethods.PUT,
    data: {
      is_matter: true,
    },
    params: {
      group_id: this.id,
    },
  };

  const responseData = await ESPRMAPIManager.authorizeRequest(requestConfig);
  const fabricId = responseData.fabric_id;

  if (!fabricId) {
    throw new ESPRMMatterFabricError(
      MatterFabricErrorCodes.FABRIC_CONVERSION_FAILED
    );
  }

  return new ESPRMFabric({
    ...this,
    isMatter: true,
    fabricId,
  });
};

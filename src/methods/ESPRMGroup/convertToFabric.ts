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

/**
 * Augments the ESPRMGroup class with the `convertToFabric` method to convert existing groups to Matter fabrics.
 * This module extension adds the ability to transform regular Rainmaker groups into Matter-enabled groups
 * with all necessary Matter-specific credentials and configuration.
 */
declare module "@espressif/rainmaker-base-sdk/ESPRMGroup" {
  interface ESPRMGroup {
    /**
     * Converts an existing Rainmaker group into a Matter fabric.
     * This method enables Matter device commissioning and provisioning for an existing group.
     * The group will be assigned Matter-specific attributes such as fabric ID, IPK, and certificates.
     *
     * @returns A promise that resolves to a fully populated ESPRMFabric instance
     * @throws Error if the group is already a Matter fabric
     * @throws ESPRMError if the conversion fails or group doesn't exist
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

  const requestData = {
    is_matter: true,
  };

  const requestParams = {
    group_id: this.id,
  };

  const requestConfig = {
    url: APIEndpoints.USER_GROUP,
    method: HTTPMethods.PUT,
    data: requestData,
    params: requestParams,
  };

  const responseData = await ESPRMAPIManager.authorizeRequest(requestConfig);

  // Extract fabric_id from response (this is the Matter fabric identifier)
  const fabricId = responseData.fabric_id;
  if (!fabricId) {
    throw new ESPRMMatterFabricError(
      MatterFabricErrorCodes.FABRIC_CONVERSION_FAILED
    );
  }

  const groupInfo = {
    ...this,
    isMatter: true,
    fabricId: fabricId,
  };

  const fabricInstance = new ESPRMFabric(groupInfo);
  return fabricInstance;
};

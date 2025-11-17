/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  ESPRMAPIManager,
  APIEndpoints,
  HTTPMethods,
} from "@espressif/rainmaker-base-sdk";
import { ESPRMFabric } from "../../ESPRMFabric";
import { ESPRMFabricDetails, ESPRMFabricInterface } from "../../types/matter";
import { transformGroupsAndFabricsResponse } from "../../services/ESPRMMatterHelpers/TransformGroupsAndFabricsResponse";
import { ESPRMMatterFabricError } from "../../utils/error/ESPRMMatterFabricError";
import { MatterFabricErrorCodes } from "../../utils/constants";

/**
 * Augments the ESPRMFabric class with the `getFabricDetails` method to retrieve fabric details.
 */
declare module "../../ESPRMFabric" {
  interface ESPRMFabric {
    /**
     * Retrieves the fabric details for this Matter fabric.
     *
     * @returns A promise that resolves to the fabric details containing Matter-specific information
     */
    getFabricDetails(): Promise<ESPRMFabricDetails>;
  }
}

ESPRMFabric.prototype.getFabricDetails =
  async function (): Promise<ESPRMFabricDetails> {
    const requestParams = {
      group_id: this.id,
      fabric_details: true,
    };

    const requestConfig = {
      url: APIEndpoints.USER_GROUP,
      method: HTTPMethods.GET,
      params: requestParams,
    };

    const response = await ESPRMAPIManager.authorizeRequest(requestConfig);

    const transformedFabricInfo = transformGroupsAndFabricsResponse(
      response.groups
    );
    if (transformedFabricInfo.length === 0) {
      throw new ESPRMMatterFabricError(MatterFabricErrorCodes.FABRIC_NOT_FOUND);
    }
    const fabricData = transformedFabricInfo[0] as ESPRMFabricInterface;

    this.fabricDetails = fabricData.fabricDetails as ESPRMFabricDetails;

    return this.fabricDetails;
  };

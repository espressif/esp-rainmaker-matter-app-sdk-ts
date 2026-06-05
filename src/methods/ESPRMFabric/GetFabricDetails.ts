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
import { ESPRMFabricDetails } from "../../types/fabric";
import { toFabricDetails } from "../../services/ESPRMMatterHelpers/TransformGroupsResponse";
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
    const rawGroup = response.groups?.[0] as Record<string, unknown> | undefined;

    if (!rawGroup) {
      throw new ESPRMMatterFabricError(MatterFabricErrorCodes.FABRIC_NOT_FOUND);
    }

    const fabricDetails = toFabricDetails(
      rawGroup.fabric_details as Record<string, unknown> | undefined
    );

    if (!fabricDetails) {
      throw new ESPRMMatterFabricError(MatterFabricErrorCodes.FABRIC_NOT_FOUND);
    }

    this.fabricDetails = fabricDetails;

    return fabricDetails;
  };

/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMUser, ESPRMGroup } from "@espressif/rainmaker-base-sdk";
import { ESPRMFabric } from "../../ESPRMFabric";
import { ESPRMMatterCommissioningError } from "../../utils/error/ESPRMMatterCommissioningError";
import { MatterCommissioningErrorCodes } from "../../utils/constants";
declare module "@espressif/rainmaker-base-sdk/ESPRMUser" {
  interface ESPRMUser {
    prepareFabricForMatterCommissioning(
      item: ESPRMGroup | ESPRMFabric
    ): Promise<ESPRMFabric>;
  }
}

/**
 * Prepares a group or fabric for Matter commissioning.
 *
 * @param item - The selected group or fabric from getGroupsAndFabrics()
 * @returns Promise<{fabric: ESPRMFabric, csrData: any}> - Prepared fabric ready for commissioning
 * @throws {ESPRMMatterValidationError} If the item is invalid
 * @throws {ESPRMMatterCommissioningError} If commissioning preparation fails
 */
ESPRMUser.prototype.prepareFabricForMatterCommissioning = async function (
  item: ESPRMGroup | ESPRMFabric
): Promise<ESPRMFabric> {
  try {
    let preparedFabric: ESPRMFabric;

    if ("fabricDetails" in item) {
      // This checks if fabricDetails is present in the item
      // which means the item is already a fabric and doesn't need to be converted
      preparedFabric = item as ESPRMFabric;
    } else if (item instanceof ESPRMGroup) {
      // If fabricDetails is not present, the item is a group and needs to be converted to a fabric
      preparedFabric = await item.convertToFabric();
    } else {
      throw new ESPRMMatterCommissioningError(
        MatterCommissioningErrorCodes.FABRIC_PREPARATION_FAILED
      );
    }

    const fabricDetails = await preparedFabric.getFabricDetails();

    preparedFabric.fabricDetails = fabricDetails;

    return preparedFabric;
  } catch (error) {
    throw error;
  }
};

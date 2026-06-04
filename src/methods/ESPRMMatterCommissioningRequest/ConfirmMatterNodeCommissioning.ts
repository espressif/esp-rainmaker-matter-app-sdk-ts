/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMMatterCommissioningRequest } from "../../ESPRMMatterCommissioningRequest";
import { ESPRMConfirmMatterNodeRequest } from "../../types/io/input";
import {
  ESPRMConfirmCommissioningResponse,
  ESPRMConfirmRainMakerMatterNodeResponse,
} from "../../types/io/output";
import { ESPRMMatterValidationError } from "../../utils/error/ESPRMMatterValidationError";
import {
  MatterStatusTypes,
  MatterNodeTypes,
  MatterValidationErrorCodes,
} from "../../utils/constants";
import {
  confirmPureMatterNode,
  confirmRainMakerMatterNode,
} from "../../services/ESPRMMatterHelpers/CommissioningRequestHelpers";

declare module "../../ESPRMMatterCommissioningRequest" {
  interface ESPRMMatterCommissioningRequest {
    /**
     * Confirms Matter node commissioning with enhanced support for both pure Matter and RainMaker + Matter nodes.
     *
     * @param request - The confirmation request supporting both node types
     * @returns A promise that resolves to the appropriate confirmation response based on node type
     * @throws Error if request ID, group ID, or status validation fails
     * @throws Error if unsupported node type is provided
     * @throws Error if the API call fails
     */
    confirmMatterNodeCommissioning(
      request: ESPRMConfirmMatterNodeRequest
    ): Promise<
      | ESPRMConfirmCommissioningResponse
      | ESPRMConfirmRainMakerMatterNodeResponse
    >;
  }
}
ESPRMMatterCommissioningRequest.prototype.confirmMatterNodeCommissioning =
  async function (
    request: ESPRMConfirmMatterNodeRequest
  ): Promise<
    ESPRMConfirmCommissioningResponse | ESPRMConfirmRainMakerMatterNodeResponse
  > {
    if (!this.requestId || this.requestId.trim() === "") {
      throw new ESPRMMatterValidationError(
        MatterValidationErrorCodes.MISSING_REQUEST_ID
      );
    }

    if (!this.groupId || this.groupId.trim() === "") {
      throw new ESPRMMatterValidationError(
        MatterValidationErrorCodes.MISSING_GROUP_ID
      );
    }

    if (
      !request.status ||
      (request.status !== MatterStatusTypes.SUCCESS &&
        request.status !== MatterStatusTypes.FAILED)
    ) {
      throw new ESPRMMatterValidationError(
        MatterValidationErrorCodes.INVALID_STATUS
      );
    }

    // Handle different node types
    if (request.nodeType === MatterNodeTypes.PURE_MATTER) {
      return confirmPureMatterNode(request, this.requestId, this.groupId);
    } else if (request.nodeType === MatterNodeTypes.RAINMAKER_MATTER) {
      return confirmRainMakerMatterNode(request, this.requestId, this.groupId);
    } else {
      throw new ESPRMMatterValidationError(
        MatterValidationErrorCodes.UNSUPPORTED_NODE_TYPE
      );
    }
  };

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
import { ESPRMIssueUserNoCRequest } from "../../types/io/input";
import { ESPRMIssueUserNoCResponse } from "../../types/io/output";
import { ESPRMMatterValidationError } from "../../utils/error/ESPRMMatterValidationError";
import {
  MatterAPIOperations,
  MatterCSRTypes,
  MatterValidationErrorCodes,
} from "../../utils/constants";
import { ESPRMMatterBase } from "../../ESPRMMatterBase";

/**
 * Augments the ESPRMFabric class with the `issueUserNoC` method to issue user certificates.
 * This module extension adds the ability to issue Node Operational Certificates (NoCs) for users
 * within Matter fabrics, enabling user authentication and access control.
 */
declare module "../../ESPRMFabric" {
  interface ESPRMFabric {
    /**
     * Issues a Node Operational Certificate (NoC) for a user for this Matter fabric.
     * This method uses a Certificate Signing Request (CSR) from the user's Matter controller
     * to generate a user certificate for authentication and access control within the Matter fabric.
     * The certificate is required for user authentication and access control within the Matter fabric.
     *
     * @returns A promise that resolves to the user NoC response with certificate details
     * @throws Error if CSR is not provided or empty
     * @throws ESPRMError if the NoC issuance fails
     */
    issueUserNoC(): Promise<ESPRMIssueUserNoCResponse>;
  }
}

ESPRMFabric.prototype.issueUserNoC =
  async function (): Promise<ESPRMIssueUserNoCResponse> {
    const csrResult = await ESPRMMatterBase.ESPMatterCommissioningAdaptor.generateCSR({
      groupId: this.id,
      fabricId: this.fabricId!,
      name: this.name,
    });

    if (!csrResult.csr) {
      throw new ESPRMMatterValidationError(
        MatterValidationErrorCodes.MISSING_CSR
      );
    }

    const requestData = createRequestData(
      {
        csr: csrResult.csr,
      },
      this.id
    );

    const requestConfig = {
      url: APIEndpoints.USER_GROUP,
      method: HTTPMethods.PUT,
      data: requestData,
    };

    const response = await ESPRMAPIManager.authorizeRequest(requestConfig);

    const userNoCResponse: ESPRMIssueUserNoCResponse = {
      status: response.status,
      description: response.description,
      certificates: response.certificates?.map((cert: any) => ({
        groupId: cert.group_id,
        matterUserId: cert.matter_user_id,
        userNoC: cert.user_noc,
      })),
    };

    return userNoCResponse;
  };

/**
 * Utility function to create the request data for the issue user NoC API.
 * This function transforms the ESPRMIssueUserNoCRequest parameters into the format expected
 * by the ESP RainMaker API, including Matter-specific parameters and proper field mapping.
 * It handles all optional parameters and ensures they are only included when provided.
 *
 * @param request - The issue user NoC request parameters
 * @param request.csr - A base64-encoded Certificate Signing Request from the user's Matter controller
 * @param groupId - The ID of the Matter fabric group to issue the NoC for
 * @returns A record containing the API request parameters with proper field mapping
 */
function createRequestData(
  request: ESPRMIssueUserNoCRequest,
  groupId: string
): Record<string, any> {
  const requestData: Record<string, any> = {
    operation: MatterAPIOperations.ADD,
    csr_requests: [
      {
        csr: request.csr,
        group_id: groupId,
      },
    ],
    csr_type: MatterCSRTypes.USER,
  };

  return requestData;
}

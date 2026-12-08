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
import { ESPRMIssueNodeNoCRequest } from "../../types/io/input";
import { ESPRMMatterCommissioningRequest } from "../../ESPRMMatterCommissioningRequest";
import {
  MatterAPIOperations,
  MatterCSRTypes,
  MatterPostMessageTypes,
  MatterValidationErrorCodes,
} from "../../utils/constants";
import { ESPRMMatterBase } from "../../ESPRMMatterBase";
import { ESPRMMatterValidationError } from "../../utils/error/ESPRMMatterValidationError";
import { ESPRMFabricDetails } from "../../types/fabric";

/**
 * Augments the ESPRMFabric class with the `issueNodeNoC` method to request Matter node certificates.
 * This module extension adds the ability to issue Node Operational Certificates (NoCs) for Matter devices
 * using Certificate Signing Requests (CSR) obtained from app-level adapters during commissioning.
 */
declare module "../../ESPRMFabric" {
  interface ESPRMFabric {
    /**
     * Issues a Matter Node Operational Certificate (NoC) for this fabric using the configured adapter.
     * This method coordinates with the Matter commissioning adapter to:
     * 1. Generate CSR using the host platform's secure key storage (if CSR not provided)
     * 2. Call the RainMaker API to issue the NoC
     * 3. Send the response data back to the host platform
     *
     * @param request - The request containing CSR and optional metadata for the Matter node
     * @param request.csr - Base64-encoded CSR string (if empty, will be generated via adapter)
     * @param request.tags - Optional array of strings in key:value format for device categorization
     * @param request.metadata - Optional key-value object for node-specific metadata
     * @returns A promise that resolves to an ESPRMMatterCommissioningRequest instance
     * @throws Error if adapter is not configured or CSR generation fails
     * @throws ESPRMError if the NoC issuance fails
     */
    issueNodeNoC(
      request: ESPRMIssueNodeNoCRequest
    ): Promise<ESPRMMatterCommissioningRequest>;
  }
}

ESPRMFabric.prototype.issueNodeNoC = async function (
  request: ESPRMIssueNodeNoCRequest
): Promise<ESPRMMatterCommissioningRequest> {
  // Validate CSR
  if (!request.csr || request.csr.trim() === "") {
    throw new ESPRMMatterValidationError(
      MatterValidationErrorCodes.MISSING_CSR
    );
  }

  const requestData = createRequestData(request, this.id);
  const requestConfig = {
    url: APIEndpoints.USER_GROUP,
    method: HTTPMethods.PUT,
    data: requestData,
    headers: {
      "Content-Type": "application/json",
    },
  };

  const response = await ESPRMAPIManager.authorizeRequest(requestConfig);

  const adapter = ESPRMMatterBase.ESPMatterCommissioningAdaptor;
  if (!adapter) {
    throw new ESPRMMatterValidationError(
      MatterValidationErrorCodes.MISSING_MATTER_COMMISSIONING_ADAPTOR
    );
  }

  let fabricDetails = this.fabricDetails;
  if (!fabricDetails || !fabricDetails.rootCa) {
    fabricDetails = await this.getFabricDetails();
  }
  const nodeNoCResponse = createNodeNoCResponse(
    response,
    request,
    fabricDetails
  );
  await adapter.postMessage({
    type: MatterPostMessageTypes.ISSUE_NODE_NOC_RESPONSE,
    data: nodeNoCResponse,
  });

  const commissioningRequest = new ESPRMMatterCommissioningRequest({
    requestId: response.request_id,
    groupId: this.id,
    status: response.status,
    description: response.description,
    certificates: response.certificates,
  });

  return commissioningRequest;
};

/**
 * Utility function to create the request data for the issue node NoC API.
 * This function transforms the ESPRMIssueNodeNoCRequest parameters into the format expected
 * by the ESP RainMaker API, including Matter-specific parameters and proper field mapping.
 * It handles all optional parameters and ensures they are only included when provided.
 *
 * @param request - The node NoC request parameters
 * @param request.csr - A base64-encoded Certificate Signing Request string
 * @param request.tags - Optional array of strings in key:value format for device categorization
 * @param request.metadata - Optional key-value object for node-specific metadata
 * @param groupId - The ID of the Matter fabric group to add the node to
 * @returns A record containing the API request parameters with proper field mapping
 */
function createRequestData(
  request: ESPRMIssueNodeNoCRequest,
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
    csr_type: MatterCSRTypes.NODE,
  };

  if (request.tags && request.tags.length > 0) {
    requestData.tags = request.tags;
  }

  if (request.metadata && Object.keys(request.metadata).length > 0) {
    requestData.metadata = request.metadata;
  }

  return requestData;
}

/**
 * Utility function to create the node NoC response data.
 * This function transforms the API response into the format expected
 * by the host platform, including Matter-specific parameters and proper field mapping.
 * It handles all optional parameters and ensures they are only included when provided.
 *
 * @param cloudResponse - The API response
 * @param request - The node NoC request parameters
 * @param fabricDetails - The fabric details
 * @returns A record containing the node NoC response data with proper field mapping
 */
function createNodeNoCResponse(
  cloudResponse: Record<string, any>,
  request: ESPRMIssueNodeNoCRequest,
  fabricDetails: ESPRMFabricDetails
): Record<string, any> {
  const certificate = cloudResponse.certificates?.[0];
  return {
    status: cloudResponse.status,
    requestId: cloudResponse.request_id ?? "",
    deviceId: request.deviceId ?? "",
    rootCert: fabricDetails.rootCa ?? "",
    operationalCert: certificate?.node_noc ?? "",
    ipk: fabricDetails.ipk ?? "",
    vendorId: ESPRMMatterBase.matterVendorId,
    matterNodeId: certificate?.matter_node_id ?? "",
  };
}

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
import {
  ESPRMConfirmCommissioningRequest,
  ESPRMConfirmPureMatterNodeRequest,
  ESPRMConfirmRainMakerMatterNodeRequest,
} from "../../types/input";
import {
  ESPRMConfirmCommissioningResponse,
  ESPRMChallengeAuthResult,
  ESPRMConfirmRainMakerMatterNodeResponse,
} from "../../types/output";
import { ESPRMMatterValidationError } from "../../utils/error/ESPRMMatterValidationError";
import { MatterValidationErrorCodes } from "../../utils/constants";

/**
 * Creates the request data for confirming Matter node commissioning.
 * This helper function constructs the API request payload for basic Matter node confirmation,
 * including the request ID, status, and optional metadata.
 *
 * @param request - The confirmation request parameters
 * @param request.status - The confirmation status ("success" or "failed")
 * @param request.metadata - Optional metadata to associate with the confirmation
 * @param requestId - The unique request identifier from the commissioning request
 * @returns A record representing the formatted request payload for the API call
 */
export function createRequestData(
  request: ESPRMConfirmCommissioningRequest,
  requestId: string
): Record<string, any> {
  const requestData: Record<string, any> = {
    request_id: requestId,
    status: request.status,
  };

  if (request.metadata && Object.keys(request.metadata).length > 0) {
    requestData.metadata = request.metadata;
  }

  return requestData;
}

/**
 * Creates the request data for confirming RainMaker + Matter node commissioning.
 * This helper function constructs the API request payload for RainMaker + Matter node confirmation,
 * including challenge response data required for RainMaker cloud integration and device authentication.
 *
 * @param request - The RainMaker + Matter confirmation request parameters
 * @param request.status - The confirmation status ("success" or "failed")
 * @param request.rainmakerNodeId - RainMaker node ID obtained from the device during commissioning
 * @param request.matterNodeId - Matter node ID assigned during the commissioning process
 * @param request.challengeResponse - Challenge response signed by the device's private key
 * @param request.challenge - Optional original challenge that was sent to the device
 * @param request.metadata - Optional metadata to associate with the confirmation
 * @param requestId - The unique request identifier from the commissioning request
 * @returns A record representing the formatted request payload for RainMaker + Matter node API calls
 */
export function createRainMakerMatterRequestData(
  request: ESPRMConfirmRainMakerMatterNodeRequest,
  requestId: string
): Record<string, any> {
  const requestData: Record<string, any> = {
    request_id: requestId,
    status: request.status,
    rainmaker_node_id: request.rainmakerNodeId,
    matter_node_id: request.matterNodeId,
    challenge_response: request.challengeResponse,
  };

  const challengeValue =
    request.challenge && request.challenge.trim() !== ""
      ? request.challenge
      : request.challengeResponse;

  if (challengeValue && challengeValue.trim() !== "") {
    requestData.challenge = challengeValue;
  }

  if (request.metadata && Object.keys(request.metadata).length > 0) {
    requestData.metadata = {
      ...request.metadata,
      deviceIdentifier: request.rainmakerNodeId,
      fabricTransferComplete: true,
    };
  }

  return requestData;
}

/**
 * Confirms pure Matter node commissioning (local mesh only).
 * @param request - Pure Matter node confirmation request
 * @param request.nodeType - Always "pure_matter" for this interface
 * @param request.status - The confirmation status ("success" or "failed")
 * @param request.metadata - Optional metadata to associate with the confirmation
 * @param requestId - The unique request identifier from the commissioning request
 * @param groupId - The group ID (fabric ID) associated with this commissioning request
 * @returns Promise resolving to basic confirmation response
 * @throws Error if the API call fails
 */
export async function confirmPureMatterNode(
  request: ESPRMConfirmPureMatterNodeRequest,
  requestId: string,
  groupId: string
): Promise<ESPRMConfirmCommissioningResponse> {
  // Use the existing logic for pure Matter nodes
  const requestData = createRequestData(request, requestId);

  const requestConfig = {
    url: APIEndpoints.USER_GROUP,
    method: HTTPMethods.PUT,
    data: requestData,
    params: {
      group_id: groupId,
    },
  };

  try {
    const response = await ESPRMAPIManager.authorizeRequest(requestConfig);

    return {
      status: response.status,
      description: response.description,
    };
  } catch (error) {
    throw error;
  }
}

/**
 * Performs the challenge-response authentication for RainMaker + Matter nodes.
 * Provides cryptographic proof that the device owns the private key corresponding to its CSR.
 *
 * @param request - The challenge authentication request parameters
 * @param request.rainmakerNodeId - RainMaker node ID obtained from the device during commissioning
 * @param request.matterNodeId - Matter node ID assigned during the commissioning process
 * @param request.challengeResponse - Challenge response signed by the device's private key
 * @param request.challenge - Optional original challenge that was sent to the device
 * @param request.status - The confirmation status ("success" or "failed")
 * @param request.metadata - Optional metadata to associate with the authentication
 * @param requestId - The unique request identifier from the commissioning request
 * @param groupId - The group ID (fabric ID) associated with this commissioning request
 * @returns A promise that resolves to the authentication result with device details and timing information
 * @throws ESPRMMatterValidationError if request ID or group ID validation fails
 * @throws Error if the challenge authentication API call fails
 */
export async function performRainMakerChallengeAuth(
  request: ESPRMConfirmRainMakerMatterNodeRequest,
  requestId: string,
  groupId: string
): Promise<ESPRMChallengeAuthResult> {
  // Validation
  if (!requestId || requestId.trim() === "") {
    throw new ESPRMMatterValidationError(
      MatterValidationErrorCodes.MISSING_REQUEST_ID
    );
  }

  if (!groupId || groupId.trim() === "") {
    throw new ESPRMMatterValidationError(
      MatterValidationErrorCodes.MISSING_GROUP_ID
    );
  }

  // Create request data for confirmation with challenge response
  const requestData = createRainMakerMatterRequestData(request, requestId);

  const requestConfig = {
    url: APIEndpoints.USER_GROUP,
    method: HTTPMethods.PUT,
    data: requestData,
    params: {
      group_id: groupId,
    },
  };

  try {
    const response = await ESPRMAPIManager.authorizeRequest(requestConfig);

    // Transform response to challenge auth result
    const authResult: ESPRMChallengeAuthResult = {
      status: response.status,
      description: response.description,
      isRainmakerNode: response.is_rainmaker_node || false,
      rainmakerNodeId: request.rainmakerNodeId,
      matterNodeId: request.matterNodeId,
      nodeMetadata: response.node_metadata || {},
    };

    return authResult;
  } catch (error) {
    throw error;
  }
}

/**
 * Confirms RainMaker + Matter node commissioning (cloud + local mesh).
 * Performs challenge-response authentication to verify device ownership.
 * @param request - RainMaker + Matter node confirmation request
 * @param requestId - The unique request identifier from the commissioning request
 * @param groupId - The group ID (fabric ID) associated with this commissioning request
 * @returns Promise resolving to enhanced confirmation response with RainMaker integration details
 * @throws ESPRMMatterValidationError if required fields are missing
 * @throws Error if the API call fails
 */
export async function confirmRainMakerMatterNode(
  request: ESPRMConfirmRainMakerMatterNodeRequest,
  requestId: string,
  groupId: string
): Promise<ESPRMConfirmRainMakerMatterNodeResponse> {
  // Additional validation for RainMaker + Matter nodes
  if (!request.rainmakerNodeId || request.rainmakerNodeId.trim() === "") {
    throw new ESPRMMatterValidationError(
      MatterValidationErrorCodes.MISSING_RAINMAKER_NODE_ID
    );
  }

  if (!request.matterNodeId || request.matterNodeId.trim() === "") {
    throw new ESPRMMatterValidationError(
      MatterValidationErrorCodes.MISSING_MATTER_NODE_ID
    );
  }

  if (!request.challengeResponse || request.challengeResponse.trim() === "") {
    throw new ESPRMMatterValidationError(
      MatterValidationErrorCodes.MISSING_CHALLENGE_RESPONSE
    );
  }

  // Perform challenge authentication
  const authResult = await performRainMakerChallengeAuth(
    request,
    requestId,
    groupId
  );
  const response: ESPRMConfirmRainMakerMatterNodeResponse = {
    status: authResult.status,
    description: authResult.description,
    isRainmakerNode: authResult.isRainmakerNode,
    rainmakerNodeId: authResult.rainmakerNodeId,
    matterNodeId: authResult.matterNodeId,
    nodeMetadata: authResult.nodeMetadata,
  };

  return response;
}

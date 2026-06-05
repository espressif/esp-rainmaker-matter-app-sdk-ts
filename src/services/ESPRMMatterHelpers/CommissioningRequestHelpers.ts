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
} from "../../types/io/input";
import {
  ESPRMConfirmCommissioningResponse,
  ESPRMChallengeAuthResult,
  ESPRMConfirmRainMakerMatterNodeResponse,
} from "../../types/io/output";
import { ESPRMMatterValidationError } from "../../utils/error/ESPRMMatterValidationError";
import { MatterValidationErrorCodes } from "../../utils/constants";

function hasMetadata(metadata?: Record<string, unknown>): boolean {
  return Boolean(metadata && Object.keys(metadata).length > 0);
}

async function putGroupRequest(
  groupId: string,
  data: Record<string, unknown>
): Promise<Record<string, any>> {
  return ESPRMAPIManager.authorizeRequest({
    url: APIEndpoints.USER_GROUP,
    method: HTTPMethods.PUT,
    data,
    params: { group_id: groupId },
  });
}

function requireNonEmpty(
  value: string | undefined,
  code: (typeof MatterValidationErrorCodes)[keyof typeof MatterValidationErrorCodes]
): string {
  if (!value || value.trim() === "") {
    throw new ESPRMMatterValidationError(code);
  }
  return value;
}

export function createRequestData(
  request: ESPRMConfirmCommissioningRequest,
  requestId: string
): Record<string, any> {
  const requestData: Record<string, any> = {
    request_id: requestId,
    status: request.status,
  };

  if (hasMetadata(request.metadata)) {
    requestData.metadata = request.metadata;
  }

  return requestData;
}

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

  const challenge =
    request.challenge?.trim() || request.challengeResponse?.trim();
  if (challenge) {
    requestData.challenge = challenge;
  }

  if (hasMetadata(request.metadata)) {
    requestData.metadata = {
      ...request.metadata,
      deviceIdentifier: request.rainmakerNodeId,
      fabricTransferComplete: true,
    };
  }

  return requestData;
}

export async function confirmPureMatterNode(
  request: ESPRMConfirmPureMatterNodeRequest,
  requestId: string,
  groupId: string
): Promise<ESPRMConfirmCommissioningResponse> {
  const response = await putGroupRequest(
    groupId,
    createRequestData(request, requestId)
  );

  return {
    status: response.status,
    description: response.description,
  };
}

export async function performRainMakerChallengeAuth(
  request: ESPRMConfirmRainMakerMatterNodeRequest,
  requestId: string,
  groupId: string
): Promise<ESPRMChallengeAuthResult> {
  requireNonEmpty(requestId, MatterValidationErrorCodes.MISSING_REQUEST_ID);
  requireNonEmpty(groupId, MatterValidationErrorCodes.MISSING_GROUP_ID);

  const response = await putGroupRequest(
    groupId,
    createRainMakerMatterRequestData(request, requestId)
  );

  return {
    status: response.status,
    description: response.description,
    isRainmakerNode: response.is_rainmaker_node || false,
    rainmakerNodeId: request.rainmakerNodeId,
    matterNodeId: request.matterNodeId,
    nodeMetadata: response.node_metadata || {},
  };
}

export async function confirmRainMakerMatterNode(
  request: ESPRMConfirmRainMakerMatterNodeRequest,
  requestId: string,
  groupId: string
): Promise<ESPRMConfirmRainMakerMatterNodeResponse> {
  requireNonEmpty(
    request.rainmakerNodeId,
    MatterValidationErrorCodes.MISSING_RAINMAKER_NODE_ID
  );
  requireNonEmpty(
    request.matterNodeId,
    MatterValidationErrorCodes.MISSING_MATTER_NODE_ID
  );
  requireNonEmpty(
    request.challengeResponse,
    MatterValidationErrorCodes.MISSING_CHALLENGE_RESPONSE
  );

  const authResult = await performRainMakerChallengeAuth(
    request,
    requestId,
    groupId
  );

  return {
    status: authResult.status,
    description: authResult.description,
    isRainmakerNode: authResult.isRainmakerNode,
    rainmakerNodeId: authResult.rainmakerNodeId,
    matterNodeId: authResult.matterNodeId,
    nodeMetadata: authResult.nodeMetadata,
  };
}

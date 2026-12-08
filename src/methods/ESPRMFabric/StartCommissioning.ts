/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMFabric } from "../../ESPRMFabric";
import { ESPRMMatterBase } from "../../ESPRMMatterBase";
import { ESPRMMatterValidationError } from "../../utils/error/ESPRMMatterValidationError";
import {
  MatterPostMessageTypes,
  MatterValidationErrorCodes,
  ESPCommissioningProgressMessages,
  MatterNodeTypes,
  MatterStatusTypes,
} from "../../utils/constants";
import { ESPRMMatterCommissioningRequest } from "../../ESPRMMatterCommissioningRequest";
import {
  ESPRMNoCRequestEventData,
  ESPRMConfirmRequestEventData,
  ESPCommissioningResponse,
  ESPCommissioningResponseStatus,
} from "../../types/io/input";

/**
 * Starts Matter device commissioning.
 *
 * Adapter behaviour:
 * - Adapters that perform the cloud API calls themselves only receive progress updates from the SDK.
 * - Adapters that delegate to the SDK emit NOC and confirmation request events, and the SDK
 *   calls issueNodeNoC and confirmMatterNodeCommissioning on their behalf.
 */
declare module "../../ESPRMFabric" {
  interface ESPRMFabric {
    /**
     * Starts Matter device commissioning using the configured adapter.
     * @param onboardingPayload - QR code payload from the device
     * @param onProgress - Callback for progress updates
     * @returns Cleanup function to remove event listeners
     */
    startCommissioning(
      onboardingPayload: string,
      onProgress: (progress: ESPCommissioningResponse) => void
    ): Promise<() => void>;
  }
}

ESPRMFabric.prototype.startCommissioning = async function (
  onboardingPayload: string,
  onProgress: (progress: ESPCommissioningResponse) => void
): Promise<() => void> {
  if (!onboardingPayload?.trim()) {
    throw new ESPRMMatterValidationError(
      MatterValidationErrorCodes.MISSING_QR_DATA
    );
  }

  onProgress({
    status: ESPCommissioningResponseStatus.ON_PROGRESS,
    description: ESPCommissioningProgressMessages.STARTING_COMMISSIONING,
  });

  const adapter = ESPRMMatterBase.ESPMatterCommissioningAdaptor;
  if (!adapter) {
    throw new ESPRMMatterValidationError(
      MatterValidationErrorCodes.MISSING_MATTER_COMMISSIONING_ADAPTOR
    );
  }

  const fabric = this;

  // Event handler for adapters that delegate the cloud API calls to the SDK
  const handleMatterEvent = async (
    eventType: string,
    data: ESPRMNoCRequestEventData | ESPRMConfirmRequestEventData
  ) => {
    switch (eventType) {
      case MatterPostMessageTypes.NODE_NOC_REQUEST: {
        onProgress({
          status: ESPCommissioningResponseStatus.ON_PROGRESS,
          description: ESPCommissioningProgressMessages.REQUESTING_NOC,
        });

        const nocData = data as ESPRMNoCRequestEventData;
        
        // Handle both normalized and legacy data formats
        // Some adapters may pass requestData directly, others may nest it
        const requestData = nocData.requestData || nocData;
        
        // Validate required fields
        if (!requestData.csr || !requestData.deviceId) {
          throw new ESPRMMatterValidationError(
            MatterValidationErrorCodes.MISSING_CSR
          );
        }

        try {
          await fabric.issueNodeNoC({
            csr: requestData.csr,
            deviceId: requestData.deviceId,
          });
        } catch (error) {
          const errorObj = error as Error & { description?: string };
          const description =
            errorObj.description ||
            errorObj.message ||
            ESPCommissioningProgressMessages.NOC_REQUEST_FAILED;

          await adapter.postMessage({
            type: MatterPostMessageTypes.ISSUE_NODE_NOC_RESPONSE,
            data: {
              status: MatterStatusTypes.FAILED,
              description,
              deviceId: requestData.deviceId || "",
              errorMessage: description,
            },
          });

          throw error;
        }
        break;
      }

      case MatterPostMessageTypes.COMMISSIONING_CONFIRMATION_REQUEST: {
        onProgress({
          status: ESPCommissioningResponseStatus.ON_PROGRESS,
          description: ESPCommissioningProgressMessages.CONFIRMING_NODE,
        });

        const confirmData = data as ESPRMConfirmRequestEventData;
        
        // Handle both normalized and legacy data formats
        // Some adapters may pass requestData directly, others may nest it
        const requestData = confirmData.requestData || confirmData;
        
        // Validate required fields
        if (!requestData.requestId) {
          throw new ESPRMMatterValidationError(
            MatterValidationErrorCodes.MISSING_REQUEST_ID
          );
        }
        
        if (!requestData.matterNodeId) {
          throw new ESPRMMatterValidationError(
            MatterValidationErrorCodes.MISSING_MATTER_NODE_ID
          );
        }
        
        const isRainmakerNode = !!requestData.rainmakerNodeId?.trim();

        try {
          const commissioningRequest = new ESPRMMatterCommissioningRequest({
            requestId: requestData.requestId,
            groupId: fabric.id,
            status: MatterStatusTypes.PENDING,
            description:
              ESPCommissioningProgressMessages.COMMISSIONING_IN_PROGRESS,
          });

          await commissioningRequest.confirmMatterNodeCommissioning({
            nodeType: isRainmakerNode
              ? MatterNodeTypes.RAINMAKER_MATTER
              : MatterNodeTypes.PURE_MATTER,
            status: MatterStatusTypes.SUCCESS,
            rainmakerNodeId: requestData.rainmakerNodeId || "",
            matterNodeId: requestData.matterNodeId || "",
            challengeResponse: requestData.challengeResponse || "",
            // Fallback: use challengeResponse if challenge is not provided
            challenge:
              requestData.challenge || requestData.challengeResponse || "",
            ...(requestData.metadata && { metadata: requestData.metadata }),
          });

          onProgress({
            status: ESPCommissioningResponseStatus.SUCCESS,
            description: ESPCommissioningProgressMessages.NODE_CONFIRMED,
          });

          await adapter.postMessage({
            type: MatterPostMessageTypes.COMMISSIONING_CONFIRMATION_RESPONSE,
            data: {
              status: MatterStatusTypes.SUCCESS,
              description: ESPCommissioningProgressMessages.NODE_CONFIRMED,
              isRainmakerNode,
              rainmakerNodeId: requestData.rainmakerNodeId || "",
              matterNodeId: requestData.matterNodeId || "",
              requestId: requestData.requestId || "",
              deviceId: requestData.deviceId || "",
            },
          });
        } catch (error) {
          const errorObj = error as Error & { description?: string };
          const description =
            errorObj.description ||
            errorObj.message ||
            ESPCommissioningProgressMessages.NODE_CONFIRMATION_FAILED;
          
          await adapter.postMessage({
            type: MatterPostMessageTypes.COMMISSIONING_CONFIRMATION_RESPONSE,
            data: {
              status: MatterStatusTypes.FAILED,
              description,
              isRainmakerNode,
              rainmakerNodeId: requestData.rainmakerNodeId || "",
              matterNodeId: requestData.matterNodeId || "",
              requestId: requestData.requestId || "",
              deviceId: requestData.deviceId || "",
              errorMessage: description,
            },
          });
        }
        break;
      }

      default:
        throw new ESPRMMatterValidationError(
          MatterValidationErrorCodes.UNSUPPORTED_EVENT_TYPE
        );
    }
  };

  return adapter.startEcosystemCommissioning(
    onboardingPayload,
    this,
    handleMatterEvent
  );
};

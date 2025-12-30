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
} from "../../types/input";

/**
 * Starts Matter device commissioning.
 *
 * Platform behavior:
 * - Android: HeadlessJS tasks handle API calls; SDK provides progress updates only
 * - iOS: SDK makes API calls directly (issueNodeNoC, confirmMatterNodeCommissioning)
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

  const adapter = ESPRMMatterBase.ESPMatterAdapter;
  if (!adapter) {
    throw new ESPRMMatterValidationError(
      MatterValidationErrorCodes.MISSING_MATTER_ADAPTER
    );
  }

  const fabric = this;

  // Event handler for iOS API calls (Android uses HeadlessJS instead)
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
        const requestData = nocData.requestData || (nocData as any);

        try {
          await fabric.issueNodeNoC({
            csr: requestData.csr,
            deviceId: requestData.deviceId,
          });
        } catch (error) {
          const description =
            (error as any)?.description ||
            (error as any)?.message ||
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
        const requestData = confirmData.requestData || (confirmData as any);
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
          const description =
            (error as any)?.description ||
            (error as any)?.message ||
            ESPCommissioningProgressMessages.NODE_CONFIRMATION_FAILED;
          if (adapter) {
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
          } else {
            throw error;
          }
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

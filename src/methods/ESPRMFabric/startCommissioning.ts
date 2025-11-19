/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMFabric } from "../../ESPRMFabric";
import { ESPRMMatterBase } from "../../ESPRMMatterBase";
import { ESPRMMatterValidationError } from "../../utils/error/ESPRMMatterValidationError";
import { ESPRMMatterCommissioningError } from "../../utils/error/ESPRMMatterCommissioningError";
import {
  MatterPostMessageTypes,
  MatterValidationErrorCodes,
  MatterCommissioningErrorCodes,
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
 * Augments the ESPRMFabric class with the `startCommissioning` method to start Matter device commissioning.
 * This module extension adds the ability to start Matter device commissioning using the configured adapter.
 */
declare module "../../ESPRMFabric" {
  interface ESPRMFabric {
    /**
     * Starts Matter device commissioning using the configured adapter.
     * This method delegates to the Matter commissioning adapter to start the
     * commissioning process with event-based communication for handling
     * native requests (NODE_NOC_REQUEST, COMMISSIONING_CONFIRMATION_REQUEST, etc.).
     *
     * @param onboardingPayload - Onboarding payload data from the device
     * @param onProgress - Callback function to handle progress updates
     * @returns A promise that resolves to a cleanup function for event listeners
     * @throws Error if adapter is not configured or QR data is invalid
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
  if (!onboardingPayload || onboardingPayload.trim() === "") {
    throw new ESPRMMatterValidationError(
      MatterValidationErrorCodes.MISSING_QR_DATA
    );
  }

  onProgress({
    status: ESPCommissioningResponseStatus.ON_PROGRESS,
    description: ESPCommissioningProgressMessages.STARTING_COMMISSIONING,
  });
  // Get and use the Matter commissioning adapter directly
  const adapter = ESPRMMatterBase.ESPMatterAdapter;
  if (!adapter) {
    throw new ESPRMMatterValidationError(
      MatterValidationErrorCodes.MISSING_MATTER_ADAPTER
    );
  }

  // Set up event handler for native requests
  const handleMatterEvent = async (
    eventType: string,
    data: ESPRMNoCRequestEventData | ESPRMConfirmRequestEventData
  ) => {
    switch (eventType) {
      case MatterPostMessageTypes.NODE_NOC_REQUEST:
        // Handle NoC certificate request from native
        await handleNoCRequest(
          data as ESPRMNoCRequestEventData,
          this,
          onProgress
        );
        break;
      case MatterPostMessageTypes.COMMISSIONING_CONFIRMATION_REQUEST:
        // Handle node confirmation request from native
        await handleConfirmRequest(
          data as ESPRMConfirmRequestEventData,
          onProgress
        );
        break;
      default:
        throw new ESPRMMatterValidationError(
          MatterValidationErrorCodes.UNSUPPORTED_EVENT_TYPE
        );
    }
  };

  // Start commissioning with event-based communication
  return adapter.startEcosystemCommissioning(
    onboardingPayload,
    this,
    handleMatterEvent
  );
};

// Store the current commissioning request for confirmation
let currentCommissioningRequest: ESPRMMatterCommissioningRequest | null = null;

/**
 * Handle NoC certificate request from native platform
 * This function is called when native needs certificates from the backend
 */
async function handleNoCRequest(
  data: ESPRMNoCRequestEventData,
  fabric: ESPRMFabric,
  onProgress: (progress: ESPCommissioningResponse) => void
): Promise<void> {
  try {
    // Use standardized request data
    const { csr, deviceId } = data.requestData;

    if (!csr) {
      throw new ESPRMMatterValidationError(
        MatterValidationErrorCodes.MISSING_CSR
      );
    }

    onProgress({
      status: ESPCommissioningResponseStatus.ON_PROGRESS,
      description: ESPCommissioningProgressMessages.REQUESTING_NOC,
    });

    // Call ESP Rainmaker SDK API to get certificates
    const apiResponse = await fabric.issueNodeNoC({ csr, deviceId });

    // Store commissioning request for later confirmation
    currentCommissioningRequest = apiResponse;
  } catch (error) {
    throw error;
  }
}

/**
 * Handle node confirmation request from native platform
 * This function is called when native needs node confirmation from backend
 */
async function handleConfirmRequest(
  data: ESPRMConfirmRequestEventData,
  onProgress: (progress: ESPCommissioningResponse) => void
): Promise<void> {
  try {
    if (!currentCommissioningRequest) {
      throw new ESPRMMatterCommissioningError(
        MatterCommissioningErrorCodes.INVALID_COMMISSIONING_STATE
      );
    }

    onProgress({
      status: ESPCommissioningResponseStatus.ON_PROGRESS,
      description: ESPCommissioningProgressMessages.CONFIRMING_NODE,
    });

    // Use standardized confirmation data
    const {
      rainmakerNodeId,
      matterNodeId,
      challengeResponse,
      challenge,
      deviceId,
      requestId,
      metadata,
    } = data.requestData;

    // Confirm the node with backend using standardized data
    await currentCommissioningRequest.confirmMatterNodeCommissioning({
      nodeType: MatterNodeTypes.RAINMAKER_MATTER,
      status: MatterStatusTypes.SUCCESS,
      rainmakerNodeId,
      matterNodeId,
      challengeResponse,
      challenge: challenge ?? challengeResponse,
      ...(metadata !== undefined && { metadata }),
    });

    onProgress({
      status: ESPCommissioningResponseStatus.SUCCESS,
      description: ESPCommissioningProgressMessages.NODE_CONFIRMED,
    });

    // Send confirmation response back to native using standardized format
    const adapter = ESPRMMatterBase.ESPMatterAdapter;
    if (adapter) {
      await adapter.postMessage({
        type: MatterPostMessageTypes.COMMISSIONING_CONFIRMATION_RESPONSE,
        data: {
          status: MatterStatusTypes.SUCCESS,
          description: ESPCommissioningProgressMessages.NODE_CONFIRMED,
          isRainmakerNode: true,
          rainmakerNodeId,
          matterNodeId,
          requestId,
          deviceId,
        },
      });
    }

    // Clear the stored request
    currentCommissioningRequest = null;
  } catch (error) {
    const adapter = ESPRMMatterBase.ESPMatterAdapter;
    const description =
      (error as any)?.description ||
      (error as any)?.message ||
      "Matter node confirmation failed.";
    const errorCode =
      (error as any)?.errorCode ||
      (error as any)?.error_code ||
      (error as any)?.code ||
      "";

    if (adapter) {
      await adapter.postMessage({
        type: MatterPostMessageTypes.COMMISSIONING_CONFIRMATION_RESPONSE,
        data: {
          status: MatterStatusTypes.FAILED,
          description,
          isRainmakerNode: false,
          rainmakerNodeId: data.requestData?.rainmakerNodeId || "",
          matterNodeId: data.requestData?.matterNodeId || "",
          requestId: data.requestData?.requestId || "",
          deviceId: data.requestData?.deviceId || "",
          errorCode,
          errorMessage: description,
        },
      });
    } else {
      throw error;
    }
  } finally {
    // Clear stored request to avoid leaking state between attempts
    currentCommissioningRequest = null;
  }
}

/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  CreateGroupRequest,
  CreateGroupAPIResponse,
  ESPRMBaseConfig,
} from "@espressif/rainmaker-base-sdk";
import { MatterStatusTypes, MatterNodeTypes } from "../utils/constants";
import { ESPRMFabric } from "../ESPRMFabric";
import { ESPMatterControlAdapterInterface } from "../services/ESPMatterTransport/ESPMatterControlAdapterInterface";
import { ESPMatterAdapter as ESPMatterSubscriptionAdapter } from "../services/ESPMatterSubscriptionChannel";

/**
 * Interface for CSR generation result from native platform.
 * This represents the payload returned by the native adapter's generateCSR method.
 */
interface ESPRMCSRGenerationResult {
  /** The generated Certificate Signing Request in base64 format */
  csr?: string;
  /** Request body containing CSR requests array */
  requestBody?: string;
  /** Additional metadata from native platform */
  metadata?: Record<string, any>;
  /** Status of the CSR generation operation */
  status?: string;
}

/**
 * Unified interface for NoC request event data from native platform.
 * The native adapter should normalize platform-specific formats to this standard structure.
 */
interface ESPRMNoCRequestEventData {
  /** Event type identifier (always "NODE_NOC_REQUEST") */
  eventType: string;
  /** Standardized request data - adapters must convert platform formats to this structure */
  requestData: {
    /** Certificate Signing Request from device (base64 encoded) */
    csr: string;
    /** Device identifier */
    deviceId: string;
    /** Group/Fabric ID */
    groupId: string;
    /** Fabric ID */
    fabricId: string;
  };
}

/**
 * Unified interface for node confirmation request event data from native platform.
 * The native adapter should normalize platform-specific formats to this standard structure.
 */
interface ESPRMConfirmRequestEventData {
  /** Event type identifier (always "CONFIRM_REQUEST") */
  eventType: string;
  /** Standardized confirmation data - adapters must convert platform formats to this structure */
  requestData: {
    /** ESP RainMaker node ID */
    rainmakerNodeId: string;
    /** Matter node ID */
    matterNodeId: string;
    /** Challenge response for authentication */
    challengeResponse: string;
    /** Optional original challenge, if provided by native layer */
    challenge?: string;
    /** Device identifier (should match NOC request) */
    deviceId: string;
    /** Request ID from the commissioning process */
    requestId: string;
    /** Optional metadata from native platform  */
    metadata?: Record<string, any>;
  };
}

/**
 * Interface for postMessage payload.
 * This provides type safety for data sent from SDK to native platform.
 */
interface ESPRMNativeDataPayload {
  /** Type identifier for the data being sent (from MatterPostMessageTypes) */
  type: string;
  /** Payload data - structure varies based on type */
  data: Record<string, any>;
}

/**
 * Interface for the request parameters of generateCSR method.
 * This interface defines the parameters required to generate a Certificate Signing Request (CSR)
 * for a Matter fabric.
 */
interface ESPRMGenerateCSRRequest {
  /**
   * The ID of the target Matter fabric group.
   * This identifies which fabric the CSR request is targeting.
   */
  groupId: string;

  /**
   * The ID of the target Matter fabric.
   * This identifies which fabric the CSR request is targeting.
   */
  fabricId: string;

  /**
   * The name of the target Matter fabric.
   * This identifies which fabric the CSR request is targeting.
   */
  name: string;
}

/**
 * Enum for the status of the commissioning response.
 * This enum defines the possible statuses of the commissioning response.
 */
enum ESPCommissioningResponseStatus {
  /**
   * The status of the commissioning response is in progress.
   */
  ON_PROGRESS = "onProgress",
  /**
   * The status of the commissioning response is successful.
   */
  SUCCESS = "success",
  /**
   * The status of the commissioning response is failed.
   */
  FAILED = "failed",
}

/**
 * Interface for the response parameters of commissioning method.
 * This interface defines the parameters required to respond to a commissioning request.
 */
interface ESPCommissioningResponse {
  /**
   * The status of the commissioning response.
   * This indicates the success or failure of the commissioning operation.
   */
  status: ESPCommissioningResponseStatus;

  /**
   * The description of the commissioning response.
   * This provides additional context about the success or failure of the commissioning operation.
   */
  description?: string;
}

/**
 * Interface for ESP Matter Adapter
 *
 * This interface defines the native platform methods for Matter specific operations.
 * The adapter handles native operations and bidirectional communication between
 * the Matter SDK and native platform (Android/iOS).
 *
 * Communication pattern:
 * 1. generateCSR - Generate Certificate Signing Request using native secure storage
 * 2. startCommissioning - Start commissioning with event-based communication
 * 3. postMessage - Unified method to send typed data to native platform
 */
interface ESPMatterAdapterInterface {
  /**
   * Generate Certificate Signing Request using native secure storage
   * This method coordinates with native platform (Android KeyStore / iOS Keychain)
   * to generate CSR for Matter certificates
   *
   * @param fabricInfo - Fabric information for CSR generation
   * @param fabricInfo.groupId - Group ID for the fabric
   * @param fabricInfo.fabricId - Fabric ID for the CSR
   * @param fabricInfo.name - Fabric name
   * @returns Promise<ESPRMCSRGenerationResult> - CSR generation result
   */
  generateCSR(
    fabricInfo: ESPRMGenerateCSRRequest
  ): Promise<ESPRMCSRGenerationResult>;

  /**
   * Start Ecosystem device commissioning with event-based communication
   * This method starts the native commissioning process and sets up event listeners
   * for bidirectional communication between SDK and native platform
   *
   * @param onboardingPayload - Onboarding payload data
   * @param fabric - Prepared fabric object
   * @param onEvent - Callback function to handle events from native (NODE_NOC_REQUEST, COMMISSIONING_CONFIRMATION_REQUEST, etc.)
   * @returns Promise<() => void> - Cleanup function to remove event listeners
   */
  startEcosystemCommissioning(
    onboardingPayload: string,
    fabric: ESPRMFabric,
    onEvent: (
      eventType: string,
      data: ESPRMNoCRequestEventData | ESPRMConfirmRequestEventData
    ) => void
  ): Promise<() => void>;

  /**
   * Send typed data to native platform
   * This unified method routes different types of data to appropriate native methods
   * based on the data type (COMMISSIONING_CONFIRMATION_RESPONSE, ISSUE_NODE_NOC_RESPONSE, etc.)
   *
   * @param payload - Typed payload containing data type and data
   * @param payload.type - Data type identifier for routing to correct native method
   * @param payload.data - Actual data to send to native platform
   * @returns Promise<any> - Native processing result
   */
  postMessage(payload: ESPRMNativeDataPayload): Promise<any>;
}

/**
 * Interface for the request parameters of getGroupsAndFabrics method.
 */
interface ESPRMGetGroupsAndFabricsRequest {
  /**
   * If true, includes the list of node IDs in the response for each group.
   * This provides detailed node information for each group/fabric.
   */
  withNodeList?: boolean;

  /**
   * If true, includes Matter fabric details in the response.
   * Note: This parameter works with group ID, isMatter, or groupName filters only.
   * For general group listing, this parameter can be discarded.
   */
  withFabricDetails?: boolean;

  /**
   * If true, filters the response to include only Matter-enabled groups (fabrics).
   * Required when using withFabricDetails in a list call (without group ID).
   */
  isMatter?: boolean;

  /**
   * Number of results to return per page for pagination.
   * Used to control the size of the response and enable paginated data retrieval.
   */
  resultCount?: number;
}

/**
 * Interface for the request parameters of getFabricById method.
 * This interface defines the parameters required to retrieve a specific Matter fabric
 * by its unique identifier, with optional flags to customise the response content.
 */
interface ESPRMGetFabricByIdRequestParams {
  /**
   * The unique identifier of the Matter fabric group to retrieve.
   * This ID should be obtained from the ESPRMGroup instance and maps to group_id in the API call.
   */
  id: string;

  /**
   * If true, filters the response to include only Matter-enabled groups.
   * This ensures that only Matter fabrics are returned in the response.
   */
  isMatter?: boolean;

  /**
   * If true, includes the list of node IDs in the response for the fabric.
   * This provides detailed node information for the specific Matter fabric.
   */
  withNodeList?: boolean;

  /**
   * If true, includes subgroups and fabrics in the response.
   * This enables retrieval of nested group structures within the fabric.
   */
  withSubGroups?: boolean;

  /**
   * If true, includes detailed node information in the response.
   * This provides comprehensive node details beyond just node IDs.
   */
  withNodeDetails?: boolean;

  /**
   * If true, includes Matter node IDs with their corresponding Rainmaker IDs.
   * This provides the mapping between Matter and Rainmaker node identifiers.
   */
  withMatterNodeList?: boolean;

  /**
   * If true, includes Matter fabric details in the response.
   * This provides comprehensive fabric information including certificates and credentials.
   */
  withFabricDetails?: boolean;
}

/**
 * Interface for the request parameters of getFabricByName method.
 * This interface defines the parameters required to retrieve a specific Matter fabric
 * by its group name, with optional flags to customise the response content.
 */
interface ESPRMGetFabricByNameRequestParams {
  /**
   * The name of the Matter fabric group to retrieve.
   */
  name: string;

  /**
   * If true, filters the response to include only Matter-enabled groups.
   * This ensures that only Matter fabrics are returned in the response.
   */
  isMatter?: boolean;

  /**
   * If true, includes the list of node IDs in the response for the fabric.
   * This provides detailed node information for the specific Matter fabric.
   */
  withNodeList?: boolean;

  /**
   * If true, includes detailed node information in the response.
   * This provides comprehensive node details beyond just node IDs.
   */
  withNodeDetails?: boolean;

  /**
   * If true, includes subgroups and fabrics in the response.
   * This enables retrieval of nested group structures within the fabric.
   */
  withSubGroups?: boolean;

  /**
   * If true, includes Matter node IDs with their corresponding Rainmaker node IDs.
   */
  withMatterNodeList?: boolean;

  /**
   * If true, includes Matter fabric details in the response.
   */
  withFabricDetails?: boolean;
}

/**
 * Interface for the request parameters of issueNodeNoC method.
 * This interface defines the parameters required to issue a Node Operational Certificate (NoC)
 * for a Matter device using a Certificate Signing Request (CSR) obtained from app-level adapters during commissioning.
 */
interface ESPRMIssueNodeNoCRequest {
  /**
   * A base64-encoded Certificate Signing Request string received from the Matter device
   * during the commissioning process. This CSR is typically generated by Matter device
   * commissioning flows at the application layer.
   */
  csr: string;

  /**
   * Optional array of strings in key:value format for device categorization.
   * Example: ["device_type:light", "room:kitchen"]
   */
  tags?: string[];

  /**
   * Optional key-value object for node-specific metadata.
   * This can include device information, location, or other custom properties.
   */
  metadata?: Record<string, any>;

  /**
   * Optional device identifier supplied by the native layer for response enrichment.
   */
  deviceId?: string;
}

/**
 * Interface for the request parameters of issueUserNoC method.
 * This interface defines the parameters required to issue a Node Operational Certificate (NoC)
 * for a user within a Matter fabric using a Certificate Signing Request from the user's Matter controller.
 */
interface ESPRMIssueUserNoCRequest {
  /**
   * A base64-encoded Certificate Signing Request from the user's Matter controller.
   * This CSR is used to generate a user certificate for authentication and access control
   * within the Matter fabric.
   */
  csr: string;
}

/**
 * Base interface for confirming Matter node commissioning.
 * This interface defines the common parameters required for all types of Matter node commissioning confirmation.
 * It serves as the foundation for both pure Matter and RainMaker + Matter node confirmation requests.
 */
interface ESPRMConfirmCommissioningRequest {
  /**
   * The status of the commissioning confirmation request.
   * Must be either "success" to confirm successful commissioning or "failed" to indicate failure.
   */
  status: typeof MatterStatusTypes.SUCCESS | typeof MatterStatusTypes.FAILED;

  /**
   * Optional metadata to associate with the commissioning confirmation.
   * This can include device information, commissioning details, or other relevant properties.
   */
  metadata?: Record<string, any>;
}

/**
 * Interface for confirming pure Matter node commissioning.
 * This interface is used for devices that only support local Matter communication
 * and do not have RainMaker cloud integration capabilities.
 */
interface ESPRMConfirmPureMatterNodeRequest
  extends ESPRMConfirmCommissioningRequest {
  /**
   * The type of node being confirmed. Always "pure_matter" for this interface.
   * This indicates that the device only supports local Matter mesh communication.
   */
  nodeType: typeof MatterNodeTypes.PURE_MATTER;
}

/**
 * Interface for confirming RainMaker + Matter node commissioning.
 * This interface is used for devices that support both RainMaker cloud integration
 * and local Matter mesh communication, providing hybrid connectivity capabilities.
 */
interface ESPRMConfirmRainMakerMatterNodeRequest
  extends ESPRMConfirmCommissioningRequest {
  /**
   * The type of node being confirmed. Always "rainmaker_matter" for this interface.
   * This indicates that the device supports both RainMaker cloud and local Matter communication.
   */
  nodeType: typeof MatterNodeTypes.RAINMAKER_MATTER;

  /**
   * RainMaker node ID obtained from the device during commissioning.
   * This ID is used for cloud-based device management and control.
   */
  rainmakerNodeId: string;

  /**
   * Matter node ID that was assigned during the commissioning process.
   * This ID is used for local Matter mesh communication and device identification.
   */
  matterNodeId: string;

  /**
   * Challenge response signed by the device's private key.
   * This cryptographic proof demonstrates that the device owns the private key
   * corresponding to its Certificate Signing Request (CSR).
   */
  challengeResponse: string;

  /**
   * The original challenge that was sent to the device for verification.
   * This is used for server-side verification of the challenge response.
   * Optional parameter that can be omitted if not required for verification.
   */
  challenge?: string;
}

/**
 * Union type for all Matter node confirmation requests.
 * This type supports both pure Matter nodes (local mesh only) and RainMaker + Matter nodes
 * (cloud + local mesh), enabling flexible device commissioning confirmation.
 */
type ESPRMConfirmMatterNodeRequest =
  | ESPRMConfirmPureMatterNodeRequest
  | ESPRMConfirmRainMakerMatterNodeRequest;

/**
 * Interface for Matter fabric creation request.
 * This extends the regular group creation request with Matter-specific fields
 * including metadata support for fabric creation.
 */
interface CreateFabricRequest extends CreateGroupRequest {
  /**
   * Optional group metadata to be stored with the fabric.
   * This metadata will be sent to the backend using the group_metadata key.
   */
  metadata?: Record<string, any>;
}

/**
 * Interface for Matter fabric creation API response.
 * This extends the regular group creation response with Matter-specific fields
 * including fabric ID for Matter-specific identification.
 */
interface CreateFabricAPIResponse extends CreateGroupAPIResponse {
  /**
   * Fabric ID assigned to the newly created Matter fabric.
   * This identifier is used for Matter-specific operations and device management.
   */
  fabric_id: string;
}

/**
 * Configuration options for ESP Rainmaker Matter SDK.
 * Extends the base SDK configuration with Matter-specific adapters.
 */
interface ESPRMMatterBaseConfig extends ESPRMBaseConfig {
  /**
   * Matter adapter for handling Matter specific operations.
   * This adapter provides the interface between the SDK and the native Matter
   * implementation in the application layer.
   */
  matterAdapter?: ESPMatterAdapterInterface;

  /**
   * Matter control adapter for handling Matter cluster commands.
   * This adapter is used for local Matter control operations (OnOff, LevelControl, etc.).
   * Optional - if not provided, local Matter control will not be available.
   */
  matterControlAdapter?: ESPMatterControlAdapterInterface;

  /**
   * Matter subscription adapter for handling Matter attribute subscriptions.
   * This adapter is used for receiving real-time device updates via Matter protocol.
   * Optional - if not provided, Matter subscription channel will not be available.
   * 
   * When provided, enables the Matter subscription channel for low-latency local updates.
   * The subscription channel can be registered with the subscription manager to receive
   * device parameter updates directly from Matter devices on the local network.
   * 
   * @example
   * ```typescript
   * ESPRMMatterBase.configure({
   *   // ... other config
   *   matterSubscriptionAdapter: myMatterSubscriptionAdapter
   * });
   * 
   * // Initialize Matter subscription channel
   * await ESPRMMatterBase.initializeMatterSubscription();
   * ```
   */
  matterSubscriptionAdapter?: ESPMatterSubscriptionAdapter;

  /**
   * Matter vendor ID for device commissioning.
   * This ID is required and must be provided during SDK configuration.
   * It is used during Matter commissioning to identify the vendor.
   * Example: "0x131B" (Espressif vendor ID)
   */
  matterVendorId: string;
}

export {
  ESPRMCSRGenerationResult,
  ESPRMNoCRequestEventData,
  ESPRMConfirmRequestEventData,
  ESPRMNativeDataPayload,
  ESPMatterAdapterInterface,
  ESPRMGetGroupsAndFabricsRequest,
  ESPRMGetFabricByIdRequestParams,
  ESPRMGetFabricByNameRequestParams,
  ESPRMIssueNodeNoCRequest,
  ESPRMIssueUserNoCRequest,
  ESPRMConfirmCommissioningRequest,
  ESPRMConfirmPureMatterNodeRequest,
  ESPRMConfirmRainMakerMatterNodeRequest,
  ESPRMConfirmMatterNodeRequest,
  CreateFabricRequest,
  CreateFabricAPIResponse,
  ESPRMMatterBaseConfig,
  ESPCommissioningResponseStatus,
  ESPCommissioningResponse,
  ESPRMGenerateCSRRequest,
};

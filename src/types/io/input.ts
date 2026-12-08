/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  CreateGroupRequest,
  CreateGroupAPIResponse,
  ESPRMBaseConfig,
  ESPRMNode,
  GetGroupsRequestParams,
} from "@espressif/rainmaker-base-sdk";
import {
  MatterControlErrorCodes,
  MatterControlOperations,
  MatterStatusTypes,
  MatterNodeTypes,
} from "../../utils/constants";
import { ESPRMFabric } from "../../ESPRMFabric";
import { ESPMatterControlAdapterInterface } from "../../services/ESPMatterTransport/ESPMatterControlAdapterInterface";
import { ESPMatterAdapter as ESPMatterSubscriptionAdapter } from "../../services/ESPMatterSubscriptionChannel";
import type { ClusterConfigMap } from "../../config/cluster.types";
import type { MatterControlResult } from "./output";

/**
 * mDNS browse parameters for Matter local discovery.
 */
interface ESPMatterDiscoveryParamsInterface {
  /** mDNS service type to browse, e.g. `_matter._tcp.`. */
  serviceType: string;
  /** mDNS domain, typically `local.`. */
  domain: string;
}

/**
 * Local discovery adapter contract used by Matter SDK for operational discovery.
 * Application code bridges this interface to the host platform's discovery module.
 */
interface ESPMatterLocalDiscoveryAdapterInterface {
  /**
   * Start discovery and stream discovered payloads to callback.
   * Returns an optional cleanup function to remove listeners.
   */
  startDiscovery(
    callback: (data: Record<string, unknown>) => void,
    params: ESPMatterDiscoveryParamsInterface
  ): Promise<void | (() => void)> | void | (() => void);

  /**
   * Stop discovery for a specific service type (preferred for multi-browse setups).
   */
  stopDiscoveryForType?(
    serviceType: string
  ): Promise<void> | void;

  /**
   * Stop all active discovery sessions (fallback for adapters without per-type stop).
   */
  stopDiscovery?(): Promise<void> | void;

  /**
   * Register listener for discovery-lost payloads.
   * Returns an optional cleanup function to remove listener.
   */
  addLostListener?(
    callback: (data: Record<string, unknown>) => void,
    params?: ESPMatterDiscoveryParamsInterface
  ): Promise<void | (() => void)> | void | (() => void);
}

/**
 * Interface for CSR generation result from the host platform.
 * This represents the payload returned by the commissioning adapter's generateCSR method.
 */
interface ESPRMCSRGenerationResult {
  /** The generated Certificate Signing Request in base64 format */
  csr?: string;
  /** Request body containing CSR requests array */
  requestBody?: string;
  /** Additional metadata from the host platform */
  metadata?: Record<string, any>;
  /** Status of the CSR generation operation */
  status?: string;
}

/**
 * Unified interface for NoC request event data from the host platform.
 * The commissioning adapter should normalize platform-specific formats to this standard structure.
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
 * Unified interface for node confirmation request event data from the host platform.
 * The commissioning adapter should normalize platform-specific formats to this standard structure.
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
    /** Optional original challenge, if provided by the host platform */
    challenge?: string;
    /** Device identifier (should match NOC request) */
    deviceId: string;
    /** Request ID from the commissioning process */
    requestId: string;
    /** Optional metadata from the host platform */
    metadata?: Record<string, any>;
  };
}

/**
 * Interface for postMessage payload.
 * This provides type safety for data sent from the SDK to the host platform.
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
 * Interface for ESP Matter Commissioning Adaptor
 *
 * This interface defines the host platform methods for Matter commissioning operations.
 * The adaptor handles platform operations and bidirectional communication between
 * the Matter SDK and the host platform's Matter implementation.
 *
 * Communication pattern:
 * 1. generateCSR - Generate Certificate Signing Request using the host platform's secure key storage
 * 2. startCommissioning - Start commissioning with event-based communication
 * 3. postMessage - Unified method to send typed data to the host platform
 */
interface ESPMatterCommissioningAdaptorInterface {
  /**
   * Generate Certificate Signing Request using the host platform's secure key storage
   * This method coordinates with the host platform's secure key storage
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
   * Start Matter device commissioning with event-based communication
   * This method starts the platform commissioning process and sets up event listeners
   * for bidirectional communication between the SDK and the host platform
   *
   * @param onboardingPayload - Onboarding payload data
   * @param fabric - Prepared fabric object
   * @param onEvent - Callback function to handle events from the host platform (NODE_NOC_REQUEST, COMMISSIONING_CONFIRMATION_REQUEST, etc.)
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
   * Send typed data to the host platform
   * This unified method routes different types of data to the appropriate platform methods
   * based on the data type (COMMISSIONING_CONFIRMATION_RESPONSE, ISSUE_NODE_NOC_RESPONSE, etc.)
   *
   * @param payload - Typed payload containing data type and data
   * @param payload.type - Data type identifier for routing to the correct platform method
   * @param payload.data - Actual data to send to the host platform
   * @returns Promise<any> - Host platform processing result
   */
  postMessage(payload: ESPRMNativeDataPayload): Promise<any>;
}

/**
 * Extended request parameters for {@link ESPRMUser.getGroups}.
 */
interface ESPRMGetGroupsRequestParams extends GetGroupsRequestParams {
  /** When true, returns only Matter fabric groups (`is_matter`). */
  fabricOnly?: boolean;
  withFabricDetails?: boolean;
  withNodeDetails?: boolean;
  withMatterNodeList?: boolean;
}

/**
 * Optional query flags for {@link ESPRMUser.getFabricById}.
 * Same options as {@link ESPRMGetGroupsRequestParams}, excluding pagination and `fabricOnly`.
 */
type ESPRMGetFabricByIdRequestParams = Omit<
  ESPRMGetGroupsRequestParams,
  "fabricOnly" | "resultCount"
>;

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
   * Optional device identifier supplied by the host platform for response enrichment.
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

type MatterControlOperation =
  (typeof MatterControlOperations)[keyof typeof MatterControlOperations];

type MatterControlErrorCode = keyof typeof MatterControlErrorCodes;

/** Matter Structure TLV used as invoke command payload. */
interface MatterDataValueStructure {
  type: "Structure";
  value: Array<{
    contextTag: number;
    data: {
      type: string;
      value: number;
      length?: number;
      octetLength?: number;
    };
  }>;
}

/** Target Matter end-device referenced in broker cmd-resp write/invoke payloads. */
interface MatterControllerTargetObject {
  matter_node_id: string;
  matter_endpoint_id: string;
}

/** One attribute path in a Matter controller read (cmd 4354) payload. */
interface MatterControllerAttributePath {
  endpoint_id: string;
  cluster_id: string;
  attribute_id: string;
}

/** Read `data` for cmd 4354 (`attribute_paths`, no `objects`). */
interface MatterControllerReadData {
  matter_node_id: string;
  attribute_paths: MatterControllerAttributePath[];
}

interface MatterControllerWriteRequestPayload {
  cluster_id: string;
  attribute_id: string;
  attribute_value: unknown;
}

interface MatterControllerInvokeRequestPayload {
  cluster_id: string;
  command_id: string;
  /** Wire-ready `"contextTag:typeCode"` field map for invoke. */
  command_fields: Record<string, number>;
}

type MatterControllerRequestPayload =
  | MatterControllerWriteRequestPayload
  | MatterControllerInvokeRequestPayload;

/** Write/invoke `data` for cmds 4353 / 4352. */
interface MatterControllerWriteInvokeData {
  objects: MatterControllerTargetObject[];
  request_payload: MatterControllerRequestPayload;
}

/**
 * Wire `data` passed to RainMaker `createCmdRespRequest` for matter_controller.
 * Matches the RainMaker command-response API payload (no SDK `type` field).
 */
type MatterControllerDataRequest =
  | MatterControllerReadData
  | MatterControllerWriteInvokeData;

/** `{ cmdId, data }` ready for User/Node `createCmdRespRequest`. */
interface MatterControllerCmdRespPayload {
  cmdId: number;
  data: MatterControllerDataRequest;
}

/**
 * Metadata for the built-in matter_controller transport handler.
 * App supplies the controller RainMaker node id; SDK owns cmd-resp create/poll/parse.
 */
interface MatterControllerTransportMetadata {
  controllerNodeId: string;
  /** Optional create/poll timeout in seconds (default 60). */
  timeoutSeconds?: number;
}

interface MatterControlRequest {
  operation: MatterControlOperation;
  matterNodeId: string;
  endpointId: number;
  clusterId: number;
  attributeId?: number;
  commandId?: number;
  value?: unknown;
  invokePayload?: Record<string, unknown>;
  /**
   * Matter / RainMaker type hint for write encoding (e.g. `uint16`, `bool`).
   * Used to build typed `{ "0:U16": n }` attribute_value maps.
   */
  attributeType?: string;
  transportMode: string;
  transportMetadata: Record<string, unknown>;
}

type MatterControlInput = Omit<
  MatterControlRequest,
  "transportMode" | "transportMetadata"
>;

type MatterTransportHandler = (
  node: ESPRMNode,
  request: MatterControlRequest
) => Promise<MatterControlResult>;

/**
 * Configuration options for ESP RainMaker Matter SDK.
 * Extends the base SDK configuration with Matter-specific adapters.
 */
interface ESPRMMatterBaseConfig extends ESPRMBaseConfig {
  /**
   * Matter commissioning adaptor for handling Matter commissioning operations.
   * This adaptor provides the interface between the SDK and the platform Matter
   * implementation in the application layer.
   */
  matterCommissioningAdaptor?: ESPMatterCommissioningAdaptorInterface;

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
   * Matter local discovery adapter for discovering/lost operational services.
   * Optional - if not provided, Matter discovery subscriptions are no-op.
   */
  matterLocalDiscoveryAdapter?: ESPMatterLocalDiscoveryAdapterInterface;

  /**
   * Matter vendor ID for device commissioning.
   * This ID is required and must be provided during SDK configuration.
   * It is used during Matter commissioning to identify the vendor.
   * Example: "0x131B" (Espressif vendor ID)
   */
  matterVendorId: string;

  /**
   * App-defined Matter cluster param registry.
   * Supplied by the host app adaptor.
   * The SDK uses this to compile Matter metadata into UI-ready device params.
   */
  clusterConfig?: ClusterConfigMap;
}

export type { MatterControlOperations } from "../../utils/constants";
export {
  MatterControlOperation,
  MatterControlErrorCode,
  MatterControllerDataRequest,
  MatterControllerCmdRespPayload,
  MatterControllerTargetObject,
  MatterControllerAttributePath,
  MatterControllerReadData,
  MatterControllerWriteInvokeData,
  MatterControllerRequestPayload,
  MatterControllerWriteRequestPayload,
  MatterControllerInvokeRequestPayload,
  MatterDataValueStructure,
  MatterControllerTransportMetadata,
  MatterControlRequest,
  MatterControlInput,
  MatterTransportHandler,
  ESPRMCSRGenerationResult,
  ESPRMNoCRequestEventData,
  ESPRMConfirmRequestEventData,
  ESPRMNativeDataPayload,
  ESPMatterCommissioningAdaptorInterface,
  ESPRMGetGroupsRequestParams,
  ESPRMGetFabricByIdRequestParams,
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
  ESPMatterDiscoveryParamsInterface,
  ESPMatterLocalDiscoveryAdapterInterface,
};

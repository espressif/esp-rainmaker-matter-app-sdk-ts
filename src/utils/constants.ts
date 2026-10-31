/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

export const MATTER_CONTROLLER_DEVICE_TYPE = ["esp.device.matter-controller", "matter-controller"];

/**
 * An object containing error codes related to Matter validation issues.
 *
 * @enum {string}
 */
export const MatterValidationErrorCodes = {
  /** Error code indicating the request ID is missing or empty. */
  MISSING_REQUEST_ID: "MISSING_REQUEST_ID",
  /** Error code indicating the group ID is missing or empty. */
  MISSING_GROUP_ID: "MISSING_GROUP_ID",
  /** Error code indicating the status is invalid or missing. */
  INVALID_STATUS: "INVALID_STATUS",
  /** Error code indicating the node type is unsupported. */
  UNSUPPORTED_NODE_TYPE: "UNSUPPORTED_NODE_TYPE",
  /** Error code indicating the RainMaker node ID is missing for RainMaker + Matter nodes. */
  MISSING_RAINMAKER_NODE_ID: "MISSING_RAINMAKER_NODE_ID",
  /** Error code indicating the Matter node ID is missing for RainMaker + Matter nodes. */
  MISSING_MATTER_NODE_ID: "MISSING_MATTER_NODE_ID",
  /** Error code indicating the challenge response is missing for RainMaker + Matter nodes. */
  MISSING_CHALLENGE_RESPONSE: "MISSING_CHALLENGE_RESPONSE",
  /** Error code indicating the CSR (Certificate Signing Request) is missing. */
  MISSING_CSR: "MISSING_CSR",
  /** Error code indicating the fabric name is missing. */
  MISSING_FABRIC_NAME: "MISSING_FABRIC_NAME",
  /** Error code indicating QR data is missing or invalid. */
  MISSING_QR_DATA: "MISSING_QR_DATA",
  /** Error code indicating the Matter Vendor ID is missing during configuration. */
  MISSING_MATTER_VENDOR_ID: "MISSING_MATTER_VENDOR_ID",
  /** Error code indicating the Matter adapter is not configured. */
  MISSING_MATTER_COMMISSIONING_ADAPTOR: "MISSING_MATTER_COMMISSIONING_ADAPTOR",
  /** Error code indicating the event type is unsupported. */
  UNSUPPORTED_EVENT_TYPE: "UNSUPPORTED_EVENT_TYPE",
} as const;

/**
 * An object containing error codes related to Matter commissioning issues.
 *
 * @enum {string}
 */
export const MatterCommissioningErrorCodes = {
  /** Error code indicating the commissioning request failed. */
  COMMISSIONING_REQUEST_FAILED: "COMMISSIONING_REQUEST_FAILED",
  /** Error code indicating invalid commissioning state (e.g., confirmation without prior NOC request). */
  INVALID_COMMISSIONING_STATE: "INVALID_COMMISSIONING_STATE",
  /** Error code indicating fabric preparation failed before commissioning. */
  FABRIC_PREPARATION_FAILED: "FABRIC_PREPARATION_FAILED",
} as const;

/**
 * An object containing error codes related to Matter fabric management issues.
 *
 * @enum {string}
 */
export const MatterFabricErrorCodes = {
  /** Error code indicating the fabric not found. */
  FABRIC_NOT_FOUND: "FABRIC_NOT_FOUND",
  /** Error code indicating the fabric conversion failed. */
  FABRIC_CONVERSION_FAILED: "FABRIC_CONVERSION_FAILED",
  /** Error code indicating invalid fabric configuration. */
  INVALID_FABRIC_CONFIG: "INVALID_FABRIC_CONFIG",
} as const;

/**
 * Error codes for Matter local control operations (read / write / invoke).
 */
export const MatterControlErrorCodes = {
  /** Matter control adapter is not configured in ESPRMMatterBase.configure(). */
  MISSING_MATTER_CONTROL_ADAPTER: "MISSING_MATTER_CONTROL_ADAPTER",
  /** The node has no Matter node id (from the cloud or discovery) yet. */
  MISSING_MATTER_NODE_ID: "MISSING_MATTER_NODE_ID",
  /** Write requires matterAttributeId or equivalent param metadata. */
  MISSING_ATTRIBUTE_ID: "MISSING_ATTRIBUTE_ID",
  /** Invoke requires matterCommandId or a numeric command id from encodeValue. */
  MISSING_COMMAND_ID: "MISSING_COMMAND_ID",
  /** Unsupported Matter control operation. */
  UNSUPPORTED_OPERATION: "UNSUPPORTED_OPERATION",
  /** Adapter returned success: false without a specific error message. */
  OPERATION_FAILED: "OPERATION_FAILED",
  /** matter_controller metadata is missing controllerNodeId. */
  MISSING_CONTROLLER_TRANSPORT: "MISSING_CONTROLLER_TRANSPORT",
  /** No logged-in RainMaker user available for matter_controller cmd-resp. */
  MISSING_USER_SESSION: "MISSING_USER_SESSION",
  /** Command-response create/poll failed or returned a terminal failure status. */
  CMD_RESP_OPERATION_FAILED: "CMD_RESP_OPERATION_FAILED",
  /** Timed out waiting for the controller command-response result. */
  CMD_RESP_POLL_TIMEOUT: "CMD_RESP_POLL_TIMEOUT",
  /** Matter Structure TLV payload is malformed or incomplete. */
  INVALID_MATTER_STRUCTURE: "INVALID_MATTER_STRUCTURE",
} as const;

/** Matter local control operation types (read / write / invoke). */
export const MatterControlOperations = {
  READ: "read",
  WRITE: "write",
  INVOKE: "invoke",
} as const;

/**
 * RainMaker custom command ids for Matter controller cmd-resp
 * (CLI `create_cmd_request` / Original REST APIs).
 */
export const MatterControllerCmdIds = {
  INVOKE: 4352,
  WRITE: 4353,
  READ: 4354,
} as const;

/** Defaults for matter_controller command-response create + poll. */
export const MatterControllerCmdRespDefaults = {
  /** Matches CLI `--timeout 60` examples. */
  TIMEOUT_SECONDS: 60,
  /** Poll interval while status is requested / in_progress. */
  POLL_INTERVAL_MS: 500,
} as const;

/** Cmd-resp request statuses that mean the operation is still pending. */
export const MatterControllerCmdRespPendingStatuses = [
  "requested",
  "in_progress",
] as const;

/** Cmd-resp request statuses that mean the operation failed. */
export const MatterControllerCmdRespFailureStatuses = [
  "failure",
  "timed_out",
  "cancelled",
  "overridden",
] as const;

/** Success messages for Matter local control write/invoke. */
export const MatterControlSuccessMessages = {
  PARAM_SET: "Matter cluster param set via Matter control adapter",
} as const;

/** Represents the labels for the custom Matter errors. */
export const MatterErrorLabels = {
  ESPRMMatterValidationError: "ESPRMMatterValidationError",
  ESPRMMatterCommissioningError: "ESPRMMatterCommissioningError",
  ESPRMMatterFabricError: "ESPRMMatterFabricError",
  ESPRMMatterTransformError: "ESPRMMatterTransformError",
} as const;

/**
 * An object containing API operation constants for Matter operations.
 *
 * @enum {string}
 */
export const MatterAPIOperations = {
  ADD: "add",
} as const;

/**
 * An object containing CSR type constants for Matter certificate requests.
 *
 * @enum {string}
 */
export const MatterCSRTypes = {
  /** CSR type for Matter node certificates. */
  NODE: "node",
  /** CSR type for Matter user certificates. */
  USER: "user",
} as const;

/**
 * An object containing status constants for Matter operations.
 *
 * @enum {string}
 */
export const MatterStatusTypes = {
  /** Status indicating pending operation. */
  PENDING: "pending",
  /** Status indicating successful operation. */
  SUCCESS: "success",
  /** Status indicating failed operation. */
  FAILED: "failed",
} as const;

/**
 * Enum representing Matter node types.
 * - `pure_matter`: A pure Matter device (not running Rainmaker firmware)
 * - `rainmaker_matter`: A Rainmaker device with Matter support
 */
export enum ESPRMMatterNodeType {
  pureMatter = "pure_matter",
  rainmakerMatter = "rainmaker_matter",
}

/**
 * An object containing node type constants for Matter commissioning.
 *
 * @enum {string}
 */
export const MatterNodeTypes = {
  /** Node type for pure Matter devices (local mesh only). */
  PURE_MATTER: ESPRMMatterNodeType.pureMatter,
  /** Node type for RainMaker + Matter devices (cloud + local mesh). */
  RAINMAKER_MATTER: ESPRMMatterNodeType.rainmakerMatter,
} as const;

/**
 * An object containing message types for postMessage communication with native platform.
 * These types help the native side differentiate between different kinds of messages
 * sent from the Matter SDK via the postMessage method.
 *
 * @enum {string}
 */
export const MatterPostMessageTypes = {
  COMMISSIONING_CONFIRMATION_REQUEST: "COMMISSIONING_CONFIRMATION_REQUEST",
  COMMISSIONING_CONFIRMATION_RESPONSE: "COMMISSIONING_CONFIRMATION_RESPONSE",
  ISSUE_NODE_NOC_RESPONSE: "ISSUE_NODE_NOC_RESPONSE",
  NODE_NOC_REQUEST: "NODE_NOC_REQUEST",
} as const;

export const ESPCommissioningProgressMessages = {
  /** Message indicating the commissioning is in progress. */
  STARTING_COMMISSIONING: "Starting commissioning",
  /** Message indicating the NOC is being requested from the backend. */
  REQUESTING_NOC: "Requesting NOC from backend",
  /** Message indicating the node is being confirmed with the backend. */
  CONFIRMING_NODE: "Confirming node with backend",
  /** Message indicating the node is confirmed successfully. */
  NODE_CONFIRMED: "Node confirmed successfully",
  /** Description for commissioning request in progress. */
  COMMISSIONING_IN_PROGRESS: "Matter node commissioning in progress",
  /** Error message for NOC request failure. */
  NOC_REQUEST_FAILED: "NOC request failed.",
  /** Error message for node confirmation failure. */
  NODE_CONFIRMATION_FAILED: "Matter node confirmation failed.",
} as const;

/**
 * Subscription channel IDs for Matter SDK.
 * Extends the base SDK's subscription channel system with Matter-specific channels.
 */
export const MatterSubscriptionChannelIds = {
  /** Matter subscription channel ID for local Matter attribute subscriptions. */
  MATTER: "matter",
} as const;

/**
 * Transport mode keys for Matter node communication.
 */
export const ESPMatterTransportMode = {
  /** Local Matter communication over the LAN (operational mDNS discovery). */
  matter_local: "matter_local",
  /** Matter communication via a fabric controller device. */
  matter_controller: "matter_controller",
} as const;

/** Default transport priority for Matter nodes (local first, controller fallback). */
export const DEFAULT_MATTER_TRANSPORT_ORDER = [
  ESPMatterTransportMode.matter_local,
  ESPMatterTransportMode.matter_controller,
] as const;

/**
 * Defaults used by Matter local discovery subscriptions.
 */
export const MatterDiscoveryDefaults = {
  /** Matter operational mDNS service type. */
  SERVICE_TYPE: "_matter._tcp.",
  /** Local network mDNS domain. */
  DOMAIN: "local.",
} as const;

/** Device type for a Matter endpoint mapped to {@link ESPRMDevice}. */
export const MatterEndpointDeviceType = "matter.endpoint";

/** Param type for a Matter cluster mapped to {@link ESPRMDeviceParam}. */
export const MatterClusterParamType = "matter.cluster";

/** Service holding Matter root endpoint (0x0) metadata clusters — not shown in UI. */
export const MatterMetadataServiceName = "Matter Metadata";

/** Service type for root endpoint metadata clusters. */
export const MatterMetadataServiceType = "matter.metadata";

/** RainMaker param `dataType` values for Matter cluster params. */
export const MatterParamDataType = {
  JSON: "json",
  OBJECT: "object",
  STRING: "string",
} as const;

/** RainMaker param `uiType` values for compiled Matter cluster params. */
export const MatterParamUiType = {
  DROPDOWN: "esp.ui.dropdown",
} as const;

/** RainMaker param `properties` values for Matter cluster params. */
export const MatterParamProperty = {
  READ: "read",
  WRITE: "write",
} as const;

/** Matter cluster side labels used in param `type` (e.g. `"server:0x6"`). */
export const MatterClusterSide = {
  SERVER: "server",
  CLIENT: "client",
} as const;

/**
 * Clusters whose compiled params are filtered by the attribute list the device
 * advertises.
 *
 * ColorControl (0x300) is the one registry cluster whose params (Hue /
 * Saturation / CCT) are FEATURE-gated on real hardware: an XY- or CCT-only
 * light carries the cluster but not the Hue/Saturation attributes.
 */
export const MATTER_ATTRIBUTE_GATED_CLUSTER_IDS: readonly number[] = [0x300];

/**
 * Color Control (0x300) ids for the XY-compound color backing: a hue or
 * saturation param on an XY-only light derives from the (CurrentX, CurrentY)
 * pair and writes through MoveToColor — neither is a per-attribute mapping,
 * so these live here rather than in the app registry.
 */
export const MatterXyColorControl = {
  CLUSTER_ID: 0x300,
  CURRENT_HUE_ATTRIBUTE: 0x0,
  CURRENT_SATURATION_ATTRIBUTE: 0x1,
  CURRENT_X_ATTRIBUTE: 0x3,
  CURRENT_Y_ATTRIBUTE: 0x4,
  MOVE_TO_COLOR_COMMAND_ID: 0x7,
  /** Hue assumed when a saturation write lands before any state is known. */
  DEFAULT_HUE_DEG: 0,
  /** Saturation assumed when a hue write lands before any state is known. */
  DEFAULT_SATURATION_PCT: 100,
} as const;

export type MatterClusterSide =
  (typeof MatterClusterSide)[keyof typeof MatterClusterSide];

/**
 * Error codes for non-fatal Matter node-config transform failures.
 * Logged via {@link failSafeBuild} when a step is skipped.
 */
export const MatterTransformErrorCodes = {
  SERVICE_PARAM_TRANSFORM_FAILURE: "SERVICE_PARAM_TRANSFORM_FAILURE",
  DEVICE_PARAM_TRANSFORM_FAILURE: "DEVICE_PARAM_TRANSFORM_FAILURE",
  DEVICE_TRANSFORM_FAILURE: "DEVICE_TRANSFORM_FAILURE",
  DEVICE_INSTANTIATION_FAILURE: "DEVICE_INSTANTIATION_FAILURE",
  SERVICE_TRANSFORM_FAILURE: "SERVICE_TRANSFORM_FAILURE",
  NODE_CONFIG_DEVICES_TRANSFORM_FAILURE: "NODE_CONFIG_DEVICES_TRANSFORM_FAILURE",
  NODE_CONFIG_SERVICES_TRANSFORM_FAILURE: "NODE_CONFIG_SERVICES_TRANSFORM_FAILURE",
  ATTRIBUTE_READ_FAILURE: "ATTRIBUTE_READ_FAILURE",
  NODE_MAPPING_PARTIAL_FAILURE: "NODE_MAPPING_PARTIAL_FAILURE",
  UNSUPPORTED_MATTER_NODE_DATA: "UNSUPPORTED_MATTER_NODE_DATA",
} as const;

/** Structured `reason` values for {@link MatterTransformErrorCodes} log context. */
export const MatterTransformErrorReasons = {
  UNSUPPORTED_MATTER_NODE_DATA:
    "Node is not a Matter node (missing is_matter or metadata.Matter)",
} as const;

const MatterEndpointTypePattern = /^0x[0-9a-f]+$/i;
const MatterClusterParamTypePattern = new RegExp(
  `^(${MatterClusterSide.SERVER}|${MatterClusterSide.CLIENT}):0x[0-9a-f]+$`,
  "i"
);

/** Whether a device `type` is a Matter endpoint id (e.g. `"0x1"`). */
export function isMatterEndpointType(type: string): boolean {
  return MatterEndpointTypePattern.test(type);
}

/** Whether a param `type` is a Matter cluster id (e.g. `"server:0x6"`). */
export function isMatterClusterParamType(type: string): boolean {
  return MatterClusterParamTypePattern.test(type);
}

/** Parses a Matter endpoint id from device `type` (e.g. `"0x1"` → 1). */
export function parseMatterEndpointType(type: string): number | undefined {
  if (!isMatterEndpointType(type)) {
    return undefined;
  }
  const endpointId = parseInt(type, 16);
  return Number.isNaN(endpointId) ? undefined : endpointId;
}
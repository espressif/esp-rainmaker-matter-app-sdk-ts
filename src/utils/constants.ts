/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * An object containing error codes related to Matter validation issues.
 *
 * @enum {string}
 */
const MatterValidationErrorCodes = {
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
  MISSING_MATTER_ADAPTER: "MISSING_MATTER_ADAPTER",
  /** Error code indicating the event type is unsupported. */
  UNSUPPORTED_EVENT_TYPE: "UNSUPPORTED_EVENT_TYPE",
} as const;

/**
 * An object containing error codes related to Matter commissioning issues.
 *
 * @enum {string}
 */
const MatterCommissioningErrorCodes = {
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
const MatterFabricErrorCodes = {
  /** Error code indicating the fabric not found. */
  FABRIC_NOT_FOUND: "FABRIC_NOT_FOUND",
  /** Error code indicating the fabric conversion failed. */
  FABRIC_CONVERSION_FAILED: "FABRIC_CONVERSION_FAILED",
  /** Error code indicating invalid fabric configuration. */
  INVALID_FABRIC_CONFIG: "INVALID_FABRIC_CONFIG",
} as const;

/** Represents the labels for the custom Matter errors. */
const MatterErrorLabels = {
  ESPRMMatterValidationError: "ESPRMMatterValidationError",
  ESPRMMatterCommissioningError: "ESPRMMatterCommissioningError",
  ESPRMMatterFabricError: "ESPRMMatterFabricError",
} as const;

/**
 * An object containing API operation constants for Matter operations.
 *
 * @enum {string}
 */
const MatterAPIOperations = {
  ADD: "add",
} as const;

/**
 * An object containing CSR type constants for Matter certificate requests.
 *
 * @enum {string}
 */
const MatterCSRTypes = {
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
const MatterStatusTypes = {
  /** Status indicating pending operation. */
  PENDING: "pending",
  /** Status indicating successful operation. */
  SUCCESS: "success",
  /** Status indicating failed operation. */
  FAILED: "failed",
} as const;

/**
 * An object containing node type constants for Matter commissioning.
 *
 * @enum {string}
 */
const MatterNodeTypes = {
  /** Node type for pure Matter devices (local mesh only). */
  PURE_MATTER: "pure_matter",
  /** Node type for RainMaker + Matter devices (cloud + local mesh). */
  RAINMAKER_MATTER: "rainmaker_matter",
} as const;

/**
 * An object containing message types for postMessage communication with native platform.
 * These types help the native side differentiate between different kinds of messages
 * sent from the Matter SDK via the postMessage method.
 *
 * @enum {string}
 */
const MatterPostMessageTypes = {
  COMMISSIONING_CONFIRMATION_REQUEST: "COMMISSIONING_CONFIRMATION_REQUEST",
  COMMISSIONING_CONFIRMATION_RESPONSE: "COMMISSIONING_CONFIRMATION_RESPONSE",
  ISSUE_NODE_NOC_RESPONSE: "ISSUE_NODE_NOC_RESPONSE",
  NODE_NOC_REQUEST: "NODE_NOC_REQUEST",
} as const;

const ESPCommissioningProgressMessages = {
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
const MatterSubscriptionChannelIds = {
  /** Matter subscription channel ID for local Matter attribute subscriptions. */
  MATTER: "matter",
} as const;

/**
 * Standard Matter cluster IDs used for attribute mapping.
 * @see Matter Application Cluster Specification
 */
const MatterClusterId = {
  /** On/Off cluster */
  ON_OFF: 6,
  /** Level Control cluster */
  LEVEL_CONTROL: 8,
  /** Color Control cluster */
  COLOR_CONTROL: 768,
  /** Temperature Measurement cluster */
  TEMPERATURE_MEASUREMENT: 1026,
} as const;

/**
 * Standard Matter attribute IDs within their respective clusters.
 */
const MatterAttributeId = {
  /** OnOff attribute in On/Off cluster */
  ON_OFF: 0,
  /** CurrentLevel attribute in Level Control cluster */
  CURRENT_LEVEL: 0,
  /** CurrentHue attribute in Color Control cluster */
  CURRENT_HUE: 0,
  /** CurrentSaturation attribute in Color Control cluster */
  CURRENT_SATURATION: 1,
  /** ColorTemperatureMireds attribute in Color Control cluster */
  COLOR_TEMPERATURE_MIREDS: 7,
  /** MeasuredValue attribute in Temperature Measurement cluster */
  MEASURED_VALUE: 0,
} as const;

export {
  MatterValidationErrorCodes,
  MatterCommissioningErrorCodes,
  MatterFabricErrorCodes,
  MatterErrorLabels,
  MatterAPIOperations,
  MatterCSRTypes,
  MatterStatusTypes,
  MatterNodeTypes,
  MatterPostMessageTypes,
  ESPCommissioningProgressMessages,
  MatterSubscriptionChannelIds,
  MatterClusterId,
  MatterAttributeId,
};

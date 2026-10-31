/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Contains validation error messages for Matter operations.
 *
 * These messages are used to inform users about missing or invalid
 * parameters during Matter-specific operations like commissioning,
 * fabric management, and certificate handling.
 */
const matterValidationErrorMessages = {
  /** Error message indicating that the request ID is required and cannot be empty. */
  MISSING_REQUEST_ID:
    "ESPRMMatterValidationError: Request ID is required and cannot be empty.",
  /** Error message indicating that the group ID is required and cannot be empty. */
  MISSING_GROUP_ID:
    "ESPRMMatterValidationError: Group ID is required and cannot be empty.",
  /** Error message indicating that the status must be either 'success' or 'failed'. */
  INVALID_STATUS:
    "ESPRMMatterValidationError: Status must be either 'success' or 'failed'.",
  /** Error message indicating that the node type is not supported. */
  UNSUPPORTED_NODE_TYPE:
    "ESPRMMatterValidationError: Unsupported node type. Must be 'pure_matter' or 'rainmaker_matter'.",
  /** Error message indicating that the RainMaker node ID is required for RainMaker + Matter nodes. */
  MISSING_RAINMAKER_NODE_ID:
    "ESPRMMatterValidationError: RainMaker node ID is required for RainMaker + Matter nodes.",
  /** Error message indicating that the Matter node ID is required for RainMaker + Matter nodes. */
  MISSING_MATTER_NODE_ID:
    "ESPRMMatterValidationError: Matter node ID is required for RainMaker + Matter nodes.",
  /** Error message indicating that the challenge response is required for RainMaker + Matter nodes. */
  MISSING_CHALLENGE_RESPONSE:
    "ESPRMMatterValidationError: Challenge response is required for RainMaker + Matter nodes.",
  /** Error message indicating that the CSR (Certificate Signing Request) is required. */
  MISSING_CSR:
    "ESPRMMatterValidationError: CSR (Certificate Signing Request) is required and cannot be empty.",
  /** Error message indicating that the fabric name is required. */
  MISSING_FABRIC_NAME:
    "ESPRMMatterValidationError: Fabric name is required and cannot be empty.",
  /** Error message indicating that QR data is missing or invalid. */
  MISSING_QR_DATA:
    "ESPRMMatterValidationError: QR data is required and cannot be empty.",
  /** Error message indicating that Matter Vendor ID is required during configuration. */
  MISSING_MATTER_VENDOR_ID:
    "ESPRMMatterValidationError: Matter Vendor ID is required and cannot be empty. Please provide matterVendorId in the configuration.",
  /** Error message indicating that Matter commissioning adaptor is not configured. */
  MISSING_MATTER_COMMISSIONING_ADAPTOR:
    "ESPRMMatterValidationError: Matter commissioning adaptor is not configured. Please provide matterCommissioningAdaptor in ESPRMMatterBase.configure() before starting commissioning.",
  /** Error message indicating that the event type is unsupported. */
  UNSUPPORTED_EVENT_TYPE:
    "ESPRMMatterValidationError: Unsupported event type. Must be 'NODE_NOC_REQUEST' or 'COMMISSIONING_CONFIRMATION_REQUEST'.",
};

/**
 * Contains error messages related to Matter commissioning issues.
 *
 * These messages are used to inform users about failures during the
 * Matter device commissioning process, including challenge authentication
 * and device registration.
 */
const matterCommissioningErrorMessages = {
  /** Error message indicating that the commissioning request failed. */
  COMMISSIONING_REQUEST_FAILED:
    "ESPRMMatterCommissioningError: Matter node commissioning request failed. Please check device connectivity and try again.",
  /** Error message indicating invalid commissioning state. */
  INVALID_COMMISSIONING_STATE:
    "ESPRMMatterCommissioningError: Invalid commissioning state. Confirmation request received without prior NOC request. Please restart the commissioning process.",
  /** Error message indicating fabric preparation failed. */
  FABRIC_PREPARATION_FAILED:
    "ESPRMMatterCommissioningError: Failed to prepare fabric for Matter commissioning. Please ensure the fabric is valid and try again.",
};

/**
 * Contains error messages related to Matter fabric management issues.
 *
 * These messages are used to inform users about failures during fabric
 * operations such as creation, deletion, conversion, and access control.
 */
const matterFabricErrorMessages = {
  /** Error message indicating that the fabric was not found. */
  FABRIC_NOT_FOUND:
    "ESPRMMatterFabricError: Matter fabric not found. The specified fabric ID may be invalid or the fabric may have been deleted.",
  /** Error message indicating that the fabric conversion failed. */
  FABRIC_CONVERSION_FAILED:
    "ESPRMMatterFabricError: Failed to convert group to Matter fabric. Group may not be eligible for conversion.",
  /** Error message indicating that the fabric configuration is invalid. */
  INVALID_FABRIC_CONFIG:
    "ESPRMMatterFabricError: Invalid fabric configuration. Please check fabric parameters and security settings.",
};

/**
 * Contains error messages for non-fatal Matter node-config transform failures.
 *
 * These messages are logged when an individual transform step fails and is
 * skipped so sibling and parent transforms can continue.
 */
const matterTransformErrorMessages = {
  SERVICE_PARAM_TRANSFORM_FAILURE:
    "ESPRMMatterTransformError: Failed to transform a Matter service cluster param.",
  DEVICE_PARAM_TRANSFORM_FAILURE:
    "ESPRMMatterTransformError: Failed to transform a Matter device cluster param.",
  DEVICE_TRANSFORM_FAILURE:
    "ESPRMMatterTransformError: Failed to transform a Matter endpoint device.",
  DEVICE_INSTANTIATION_FAILURE:
    "ESPRMMatterTransformError: Failed to instantiate a Matter device on the node.",
  SERVICE_TRANSFORM_FAILURE:
    "ESPRMMatterTransformError: Failed to transform Matter root-endpoint services.",
  NODE_CONFIG_DEVICES_TRANSFORM_FAILURE:
    "ESPRMMatterTransformError: Failed to transform Matter nodeConfig devices.",
  NODE_CONFIG_SERVICES_TRANSFORM_FAILURE:
    "ESPRMMatterTransformError: Failed to transform Matter nodeConfig services.",
  ATTRIBUTE_READ_FAILURE:
    "ESPRMMatterTransformError: Failed to read a Matter cluster attribute value.",
  NODE_MAPPING_PARTIAL_FAILURE:
    "ESPRMMatterTransformError: Failed to map one or more node details during transform.",
  UNSUPPORTED_MATTER_NODE_DATA:
    "ESPRMMatterTransformError: mapMatterNodeData only supports Matter nodes (is_matter or metadata.Matter).",
};

/**
 * Error messages for Matter local control operations (read / write / invoke).
 */
const matterControlErrorMessages = {
  MISSING_MATTER_CONTROL_ADAPTER:
    "ESPRMMatterControlError: Matter control adapter not configured. Pass matterControlAdapter in ESPRMMatterBase.configure().",
  MISSING_MATTER_NODE_ID:
    "ESPRMMatterControlError: The node has no Matter node id yet.",
  MISSING_ATTRIBUTE_ID:
    "ESPRMMatterControlError: Cannot set value: param is missing matterAttributeId, matterCommandId, or writeAsCommand metadata.",
  MISSING_COMMAND_ID:
    "ESPRMMatterControlError: Matter command invoke requires matterCommandId or a numeric command id from encodeValue.",
  UNSUPPORTED_OPERATION:
    "ESPRMMatterControlError: Unsupported Matter control operation.",
  OPERATION_FAILED:
    "ESPRMMatterControlError: Matter operation failed.",
  MISSING_CONTROLLER_TRANSPORT:
    "ESPRMMatterControlError: matter_controller transport requires controllerNodeId in transport metadata.",
  MISSING_USER_SESSION:
    "ESPRMMatterControlError: matter_controller transport requires a logged-in RainMaker user for command-response.",
  CMD_RESP_OPERATION_FAILED:
    "ESPRMMatterControlError: Matter controller command-response operation failed.",
  CMD_RESP_POLL_TIMEOUT:
    "ESPRMMatterControlError: Timed out waiting for Matter controller command-response result.",
  INVALID_MATTER_STRUCTURE:
    "ESPRMMatterControlError: Invalid Matter Structure TLV for command field conversion.",
  /** Mirrors base SDK `APICallValidationErrorCodes.NODE_UNREACHABLE` for Matter transport. */
  NODE_UNREACHABLE:
    "ESPAPICallValidationError: Node is unreachable. Please check the connection.",
};

export {
  matterValidationErrorMessages,
  matterCommissioningErrorMessages,
  matterFabricErrorMessages,
  matterTransformErrorMessages,
  matterControlErrorMessages,
};

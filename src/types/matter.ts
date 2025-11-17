/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMGroupInterface } from "@espressif/rainmaker-base-sdk";

/**
 * Interface representing the detailed configuration and security information
 * for a Matter fabric. This interface contains all the cryptographic materials
 * and access control identifiers required for Matter device communication and management.
 *
 * @interface ESPRMFabricDetails
 */
interface ESPRMFabricDetails {
  /** Root Certificate Authority (CA) certificate for the Matter fabric. */
  rootCa: string;

  /** Group Category ID for administrative operations within the Matter fabric. */
  groupCatIdAdmin: string;

  /** Group Category ID for operational access within the Matter fabric. */
  groupCatIdOperate: string;

  /** Unique identifier for the Matter user within this fabric. */
  matterUserId: string;

  /** User Category ID for access control within the Matter fabric. */
  userCatId: string;

  /** Identity Protection Key (IPK) for the Matter fabric. */
  ipk: string;
}

/**
 * Interface representing a Matter fabric that extends the base ESPRMGroupInterface.
 * This interface provides the complete structure for Matter-enabled groups,
 * including fabric-specific details and associated Matter node information.
 *
 * @interface ESPRMFabricInterface
 * @extends ESPRMGroupInterface
 */
interface ESPRMFabricInterface extends ESPRMGroupInterface {
  /** Optional detailed configuration and security information for the Matter fabric. */
  fabricDetails?: ESPRMFabricDetails;
}

/**
 * Interface representing the mapping between Rainmaker node ID and Matter node ID.
 * This interface is used to maintain the relationship between devices in the
 * Rainmaker cloud platform and their corresponding Matter network identifiers.
 *
 * @interface ESPRMMatterNodeIdPair
 */
interface ESPRMMatterNodeIdPair {
  /** Rainmaker node ID from the ESP Rainmaker cloud platform. */
  nodeId: string;

  /** Matter node ID assigned within the Matter fabric. */
  matterNodeId: string;
}

interface ESPRMMatterCommissioningRequestInterface {
  /** The unique request identifier for this commissioning request. */
  requestId: string;

  /** The group ID (fabric ID) associated with this commissioning request. */
  groupId: string;

  /** Current status of the commissioning request. */
  status: string;

  /** Description of the commissioning request status. */
  description: string;

  /** Optional array of certificates returned with the commissioning request. */
  certificates?: any[];
}

export {
  ESPRMFabricInterface,
  ESPRMFabricDetails,
  ESPRMMatterNodeIdPair,
  ESPRMMatterCommissioningRequestInterface,
};

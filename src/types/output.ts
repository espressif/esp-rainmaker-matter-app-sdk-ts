/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMGroup } from "@espressif/rainmaker-base-sdk";
import { ESPRMFabric } from "../ESPRMFabric";

/**
 * Interface representing a paginated response containing groups and Matter fabrics.
 * This interface provides the structure for handling large datasets of user groups
 * and Matter fabrics with pagination support for efficient data retrieval.
 *
 * @interface ESPRMPaginatedGroupsAndFabricsResponse
 */
interface ESPRMPaginatedGroupsAndFabricsResponse {
  /**
   * Array of regular ESPRMGroup instances returned in this page.
   * These groups represent non-Fabric device groups and organizational structures.
   */
  groups: ESPRMGroup[];

  /**
   * Array of ESPRMFabric instances returned in this page.
   * These fabrics represent Fabric-enabled device groups with full Fabric capabilities.
   */
  fabrics: ESPRMFabric[];

  /**
   * Boolean indicating whether there are more pages available after the current page.
   * True if additional data can be fetched, false if this is the last page.
   */
  hasNext: boolean;

  /**
   * Optional function to fetch the next page of results.
   * This function returns a promise that resolves to the next page of groups and fabrics.
   * Only available when hasNext is true.
   */
  fetchNext?: () => Promise<ESPRMPaginatedGroupsAndFabricsResponse>;
}

/**
 * Interface representing a user certificate issued for Matter fabric access.
 * This interface contains the User Node Operational Certificate (NoC) and associated metadata
 * for a user that has been granted access to a specific Matter fabric.
 *
 * @interface ESPRMUserCertificate
 */
interface ESPRMUserCertificate {
  /**
   * Group ID of the Matter fabric this user certificate belongs to.
   * This identifier links the certificate to a specific Matter fabric group.
   */
  groupId: string;

  /**
   * Matter user ID assigned to the user within the Fabric.
   * This identifier is used for user authentication and authorization within the fabric.
   */
  matterUserId: string;

  /**
   * User Node Operational Certificate (NoC) for the user.
   * This certificate is used to authenticate and authorize the user
   * within the Fabric for secure access to fabric resources.
   */
  userNoC: string;
}

/**
 * Interface representing the response from issuing a single user Node Operational Certificate (NoC).
 * This interface provides the result of a user certificate issuance request for a specific Matter fabric.
 *
 * @interface ESPRMIssueUserNoCResponse
 */
interface ESPRMIssueUserNoCResponse {
  /**
   * Status of the certificate issuance operation.
   * Typically "success" for successful operations or "failure" for failed operations.
   */
  status: string;

  /**
   * Description of the operation result.
   * Provides additional context about the success or failure of the certificate issuance.
   */
  description: string;

  /**
   * Optional array of user certificates that were issued.
   * Contains the ESPRMUserCertificate instances with the issued NoCs and associated metadata.
   * Only present when the operation is successful and certificates are issued.
   */
  certificates?: ESPRMUserCertificate[];
}

/**
 * Base interface for Matter node commissioning confirmation responses.
 * This interface provides the common structure for all types of commissioning
 * confirmation responses, including both pure Matter and RainMaker + Matter nodes.
 *
 * @interface ESPRMConfirmCommissioningResponse
 */
interface ESPRMConfirmCommissioningResponse {
  /**
   * Status of the commissioning confirmation operation.
   * Typically "success" for successful confirmations or "failure" for failed confirmations.
   */
  status: string;

  /**
   * Description of the operation result.
   * Provides additional context about the success or failure of the commissioning confirmation.
   */
  description: string;
}

/**
 * Enhanced confirmation response for RainMaker + Matter nodes with challenge-response authentication.
 * This interface extends the base commissioning confirmation response with additional information
 * specific to devices that support both RainMaker cloud integration and local Matter mesh communication.
 *
 * @interface ESPRMConfirmRainMakerMatterNodeResponse
 * @extends ESPRMConfirmCommissioningResponse
 */
interface ESPRMConfirmRainMakerMatterNodeResponse
  extends ESPRMConfirmCommissioningResponse {
  /**
   * Boolean indicating whether the confirmed node is a RainMaker-enabled device.
   * True if the device supports RainMaker cloud integration, false otherwise.
   */
  isRainmakerNode: boolean;

  /**
   * RainMaker node ID obtained from the device during commissioning.
   * This ID is used for cloud-based device management and control through ESP Rainmaker.
   */
  rainmakerNodeId: string;

  /**
   * Matter node ID that was assigned during the commissioning process.
   * This ID is used for local Matter mesh communication and device identification.
   */
  matterNodeId: string;

  /**
   * Additional metadata associated with the confirmed node.
   * This object can contain device-specific information, configuration details,
   * or other relevant data obtained during the commissioning process.
   */
  nodeMetadata: Record<string, any>;
}

/**
 * Interface representing the result of challenge-response authentication for RainMaker + Matter nodes.
 * This interface provides comprehensive information about the authentication process,
 * including device identification, metadata, and timing information.
 *
 * @interface ESPRMChallengeAuthResult
 */
interface ESPRMChallengeAuthResult {
  /**
   * Status of the challenge-response authentication operation.
   * Typically "success" for successful authentication or "failure" for failed authentication.
   */
  status: string;

  /**
   * Description of the authentication result.
   * Provides additional context about the success or failure of the challenge-response process.
   */
  description: string;

  /**
   * Boolean indicating whether the authenticated node is a RainMaker-enabled device.
   * True if the device supports RainMaker cloud integration, false otherwise.
   */
  isRainmakerNode: boolean;

  /**
   * RainMaker node ID obtained during the authentication process.
   * This ID is used for cloud-based device management and control through ESP Rainmaker.
   */
  rainmakerNodeId: string;

  /**
   * Matter node ID that was verified during the authentication process.
   * This ID is used for local Matter mesh communication and device identification.
   */
  matterNodeId: string;

  /**
   * Additional metadata associated with the authenticated node.
   * This object can contain device-specific information, configuration details,
   * or other relevant data obtained during the authentication process.
   */
  nodeMetadata: Record<string, any>;
}

/**
 * Interface representing Matter-specific metadata from the API response.
 * This is the structure inside `metadata.Matter` as returned by the Rainmaker API.
 *
 * ```json
 * {
 *   "deviceName": "Light",
 *   "deviceType": 269,
 *   "endpoints": {
 *     "0x0": { "clusters": { "servers": { "0x6": { "attributes": [...] } } } },
 *     "0x1": { "clusters": { "servers": { "0x6": {}, "0x8": {}, "0x300": {} } } }
 *   },
 *   "group_id": "...",
 *   "isRainmaker": false
 * }
 * ```
 */
interface ESPRMMatterMetadataInterface {
  /** Device name from Matter Basic Information cluster. */
  deviceName?: string;

  /** Matter device type ID. */
  deviceType?: number;

  /**
   * Nested endpoints object from API response.
   * Keys are hex endpoint IDs ("0x0", "0x1"), values contain cluster info.
   */
  endpoints?: Record<
    string,
    {
      clusters?: {
        servers?: Record<string, { attributes?: string[] }>;
        clients?: Record<string, { attributes?: string[] }>;
      };
    }
  >;

  /** Group/Fabric ID. */
  group_id?: string;

  /** Indicates if this is a Rainmaker node with Matter support. */
  isRainmaker?: boolean;

  /** Allow additional fields from API. */
  [key: string]: any;
}

/**
 * Interface representing the complete Matter node data from the API.
 * This is the raw API response shape used as input to `ESPRMMatterNode.fromAPIResponse()`.
 *
 * The canonical path for Matter metadata is `metadata.Matter`, matching
 * Android/iOS SDKs and the Rainmaker backend API (`GET /user/nodes`).
 */
interface ESPRMMatterNodeDataInterface {
  /** Rainmaker node ID. */
  id: string;

  /** Node ID alias. */
  node_id?: string;

  /** Node type: "pure_matter" or undefined for rainmaker_matter. */
  node_type?: string;

  /** Indicates if this is a Matter node. */
  is_matter?: boolean;

  /** Role of the user. */
  role?: string;

  /** Primary user flag. */
  primary?: boolean;

  /** Connectivity status. */
  status?: {
    connectivity?: {
      connected?: boolean;
    };
  };

  /**
   * Node metadata from API.
   * Matter-specific data lives at `metadata.Matter`.
   */
  metadata?: {
    /** Matter-specific metadata (canonical path). */
    Matter?: ESPRMMatterMetadataInterface;
    req_id?: string;
    status?: string;
    [key: string]: any;
  };

  /** Configuration for Rainmaker+Matter nodes. */
  config?: Record<string, any>;

  /** Mapping timestamp. */
  mapping_timestamp?: number;
}

export {
  ESPRMUserCertificate,
  ESPRMPaginatedGroupsAndFabricsResponse,
  ESPRMIssueUserNoCResponse,
  ESPRMConfirmCommissioningResponse,
  ESPRMConfirmRainMakerMatterNodeResponse,
  ESPRMChallengeAuthResult,
  ESPRMMatterMetadataInterface,
  ESPRMMatterNodeDataInterface,
};

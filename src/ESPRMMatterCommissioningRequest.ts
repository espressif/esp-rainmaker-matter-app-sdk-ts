/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMMatterCommissioningRequestInterface } from "./types/fabric";

/**
 * Represents a Matter commissioning request that can be used to confirm commissioning.
 * This class is returned from the issueNodeNoC API and contains the request ID needed
 * for confirming the Matter node commissioning process. It supports both pure Matter nodes
 * (local mesh only) and RainMaker + Matter nodes (cloud + local mesh) with enhanced
 * challenge-response authentication capabilities.
 *
 * @class ESPRMMatterCommissioningRequest
 */
export class ESPRMMatterCommissioningRequest
  implements ESPRMMatterCommissioningRequestInterface
{
  /** The unique request identifier for this commissioning request. */
  requestId: string;

  /** The group ID (fabric ID) associated with this commissioning request. */
  groupId: string;

  /** Current status of the commissioning request. */
  status: string;

  /** Describes the current state returned by the backend for this request. */
  description: string;

  /** Optional array of certificates returned with the commissioning request. */
  certificates?: any[];

  /**
   * Creates a new ESPRMMatterCommissioningRequest instance.
   * Initializes the commissioning request with the provided data from the ESP Rainmaker platform.
   *
   * @param data - The commissioning request data from the ESP Rainmaker platform
   * @param data.requestId - The unique request identifier for this commissioning request
   * @param data.groupId - The group ID (fabric ID) associated with this commissioning request
   * @param data.status - Current status of the commissioning request
   * @param data.description - Description of the commissioning request status
   * @param data.certificates - Optional array of certificates returned with the commissioning request
   */
  constructor(data: ESPRMMatterCommissioningRequestInterface) {
    this.requestId = data.requestId;
    this.groupId = data.groupId;
    this.status = data.status;
    this.description = data.description;
    this.certificates = data.certificates;
  }
}

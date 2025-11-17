/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPBaseError } from "@espressif/rainmaker-base-sdk";
import { MatterErrorLabels } from "../constants";
import { matterFabricErrorMessages } from "./errorMessages";

/**
 * Represents a fabric management error encountered during Matter fabric operations.
 *
 * This class is used to handle errors related to Matter fabric management operations,
 * including fabric creation, deletion, conversion, access control, and configuration.
 * It extends `ESPBaseError` to provide a structured error-handling mechanism
 * specifically for Matter fabric management scenarios.
 *
 * @extends ESPBaseError
 */
export class ESPRMMatterFabricError extends ESPBaseError {
  /**
   * Creates an instance of `ESPRMMatterFabricError`.
   *
   * @param code - The error code corresponding to a specific Matter fabric error message
   *               from `matterFabricErrorMessages`.
   */
  constructor(code: keyof typeof matterFabricErrorMessages) {
    super(
      MatterErrorLabels.ESPRMMatterFabricError,
      code,
      matterFabricErrorMessages
    );
  }
}

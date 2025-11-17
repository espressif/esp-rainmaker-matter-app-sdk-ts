/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPBaseError } from "@espressif/rainmaker-base-sdk";
import { MatterErrorLabels } from "../constants";
import { matterValidationErrorMessages } from "./errorMessages";

/**
 * Represents a validation error encountered during Matter-specific operations.
 *
 * This class is used to handle errors related to invalid or missing parameters
 * in Matter operations such as commissioning, fabric management, and certificate
 * handling. It extends `ESPBaseError` to provide a structured error-handling
 * mechanism specifically for Matter validation scenarios.
 *
 * @extends ESPBaseError
 */
export class ESPRMMatterValidationError extends ESPBaseError {
  /**
   * Creates an instance of `ESPRMMatterValidationError`.
   *
   * @param code - The error code corresponding to a specific Matter validation error message
   *               from `matterValidationErrorMessages`.
   */
  constructor(code: keyof typeof matterValidationErrorMessages) {
    super(
      MatterErrorLabels.ESPRMMatterValidationError,
      code,
      matterValidationErrorMessages
    );
  }
}

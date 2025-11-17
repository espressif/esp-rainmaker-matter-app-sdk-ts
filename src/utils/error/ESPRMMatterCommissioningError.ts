/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPBaseError } from "@espressif/rainmaker-base-sdk";
import { MatterErrorLabels } from "../constants";
import { matterCommissioningErrorMessages } from "./errorMessages";

/**
 * Represents a commissioning error encountered during Matter device commissioning operations.
 *
 * This class is used to handle errors related to Matter device commissioning processes,
 * including challenge authentication, device registration, certificate issuance, and
 * fabric management during commissioning. It extends `ESPBaseError` to provide a
 * structured error-handling mechanism specifically for Matter commissioning scenarios.
 *
 * @extends ESPBaseError
 */
export class ESPRMMatterCommissioningError extends ESPBaseError {
  /**
   * Creates an instance of `ESPRMMatterCommissioningError`.
   *
   * @param code - The error code corresponding to a specific Matter commissioning error message
   *               from `matterCommissioningErrorMessages`.
   */
  constructor(code: keyof typeof matterCommissioningErrorMessages) {
    super(
      MatterErrorLabels.ESPRMMatterCommissioningError,
      code,
      matterCommissioningErrorMessages
    );
  }
}

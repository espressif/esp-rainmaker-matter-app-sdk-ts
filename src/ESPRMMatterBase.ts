/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMBase } from "@espressif/rainmaker-base-sdk";
import {
  ESPRMMatterBaseConfig,
  ESPMatterAdapterInterface,
} from "./types/input";
import { ESPRMMatterValidationError } from "./utils/error/ESPRMMatterValidationError";
import { MatterValidationErrorCodes } from "./utils/constants";

/**
 * Extended base class for configuring and managing the ESP Rainmaker Matter SDK.
 * This class extends the base ESPRMBase with Matter-specific adapter support,
 * following the same pattern as the base SDK for consistency and extensibility.
 */
export class ESPRMMatterBase extends ESPRMBase {
  /**
   * Matter adapter for the SDK.
   * This adapter handles Matter specific operations and provides
   * the interface between the SDK and the native Matter implementation.
   */
  static ESPMatterAdapter: ESPMatterAdapterInterface;

  /**
   * Matter vendor ID for device commissioning.
   * Must be configured during initialization.
   */
  static matterVendorId: string;

  /**
   * Configures the ESPRMMatterBase instance with the specified configuration.
   * Extends the base SDK configuration with Matter-specific adapters.
   * Validates the configuration and initializes necessary services including Matter adapters.
   *
   * @param config - The configuration object for the ESPRMMatterBase, extending ESPRMBaseConfig.
   * @throws {ESPConfigError} If the configuration is invalid.
   * @throws {ESPRMMatterValidationError} If Matter Vendor ID is missing.
   */
  public static configure(config: ESPRMMatterBaseConfig): void {
    // First configure the base SDK with all standard adapters
    super.configure(config);

    // Validate and configure Matter vendor ID (required)
    if (!config.matterVendorId || config.matterVendorId.trim() === "") {
      throw new ESPRMMatterValidationError(
        MatterValidationErrorCodes.MISSING_MATTER_VENDOR_ID
      );
    }
    ESPRMMatterBase.matterVendorId = config.matterVendorId;

    // Then configure Matter-specific adapters
    if (config.matterAdapter) {
      ESPRMMatterBase.ESPMatterAdapter = config.matterAdapter;
    }
  }

  /**
   * Sets the Matter adapter for the SDK.
   * This method allows setting or changing the Matter adapter after
   * initial configuration.
   *
   * @param adapter - The Matter adapter implementing ESPMatterAdapterInterface.
   */
  public static setMatterAdapter(adapter: ESPMatterAdapterInterface): void {
    ESPRMMatterBase.ESPMatterAdapter = adapter;
  }
}

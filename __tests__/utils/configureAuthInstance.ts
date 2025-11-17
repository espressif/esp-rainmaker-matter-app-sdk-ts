/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMBase } from "@espressif/rainmaker-base-sdk";
import { customStorageAdapter } from "./customStorage";

/**
 * Configures and returns an instance of ESPRMAuth.
 *
 * This function sets up the ESPRMBase configuration using environment variables
 * and a custom storage adapter, then returns the ESPRMAuth instance.
 *
 * @returns The configured ESPRMAuth instance.
 *
 * @example
 * ```typescript
 * const authInstance = configureAuthInstance();
 * ```
 */
const configureAuthInstance = () => {
  const config = {
    baseUrl: process.env.API_BASE_URL!,
    customStorageAdapter,
  };

  ESPRMBase.configure(config);
  return ESPRMBase.getAuthInstance();
};

export { configureAuthInstance };

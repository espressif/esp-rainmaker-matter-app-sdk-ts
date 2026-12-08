/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMBase } from "@espressif/rainmaker-base-sdk";
import {
  ESPRMMatterBaseConfig,
  ESPMatterCommissioningAdaptorInterface,
  ESPMatterLocalDiscoveryAdapterInterface,
} from "./types/io/input";
import { ESPMatterControlAdapterInterface } from "./services/ESPMatterTransport/ESPMatterControlAdapterInterface";
import { ESPRMMatterValidationError } from "./utils/error/ESPRMMatterValidationError";
import { MatterValidationErrorCodes, MatterSubscriptionChannelIds } from "./utils/constants";
import { registerClusterConfig } from "./config/clusterRegistry";
import { MatterSubscriptionChannel, type ESPMatterAdapter as ESPMatterSubscriptionAdapter } from "./services/ESPMatterSubscriptionChannel";

/**
 * Extended base class for configuring and managing the ESP RainMaker Matter SDK.
 * This class extends the base ESPRMBase with Matter-specific adapter support,
 * following the same pattern as the base SDK for consistency and extensibility.
 */
export class ESPRMMatterBase extends ESPRMBase {
  /**
   * Matter commissioning adaptor for the SDK.
   * This adaptor handles Matter commissioning operations and provides
   * the interface between the SDK and the platform Matter implementation.
   */
  static ESPMatterCommissioningAdaptor: ESPMatterCommissioningAdaptorInterface;

  /**
   * Matter control adapter for the SDK.
   * This adapter handles Matter cluster commands for device control.
   * Required for local Matter control operations.
   */
  static ESPMatterControlAdapter: ESPMatterControlAdapterInterface;

  /**
   * Matter subscription adapter for the SDK.
   * This adapter handles Matter attribute subscriptions for real-time device updates.
   * Optional - enables Matter local control subscription channel.
   */
  static ESPMatterSubscriptionAdapter?: ESPMatterSubscriptionAdapter;

  /**
   * Matter local discovery adapter for operational service discovery/lost events.
   * Optional - used by ESPRMUser discovery subscriptions.
   */
  static ESPMatterLocalDiscoveryAdapter?: ESPMatterLocalDiscoveryAdapterInterface;

  /**
   * Matter subscription channel instance.
   * Created when Matter subscription adapter is configured.
   */
  private static matterSubscriptionChannel?: MatterSubscriptionChannel;

  /**
   * Matter vendor ID for device commissioning.
   * Must be configured during initialization.
   */
  static matterVendorId: string;

  /**
   * The subscription channel ID used for Matter local attribute subscriptions.
   * This ID identifies the "matter" entry in the subscription channel order.
   */
  static readonly MATTER_SUBSCRIPTION_CHANNEL_ID = MatterSubscriptionChannelIds.MATTER;

  /**
   * Configures the ESPRMMatterBase instance with the specified configuration.
   * Extends the base SDK configuration with Matter-specific adapters.
   * Validates the configuration and initialises necessary services including Matter adapters.
   *
   * @param config - The configuration object for the ESPRMMatterBase, extending ESPRMBaseConfig.
   * @throws {ESPConfigError} If the configuration is invalid.
   * @throws {ESPRMMatterValidationError} If Matter Vendor ID is missing.
   */
  public static configure(config: ESPRMMatterBaseConfig): void {
    // First configure the base SDK with all standard adapters
    super.configure(config);

    (ESPRMMatterBase as unknown as { _config: ESPRMMatterBaseConfig })._config =
      config;

    // Validate and configure Matter vendor ID (required)
    if (!config.matterVendorId || config.matterVendorId.trim() === "") {
      throw new ESPRMMatterValidationError(
        MatterValidationErrorCodes.MISSING_MATTER_VENDOR_ID
      );
    }
    ESPRMMatterBase.matterVendorId = config.matterVendorId;

    if (config.matterCommissioningAdaptor) {
      ESPRMMatterBase.ESPMatterCommissioningAdaptor = config.matterCommissioningAdaptor;
    }

    if (config.matterControlAdapter) {
      ESPRMMatterBase.ESPMatterControlAdapter = config.matterControlAdapter;
    }

    if (config.matterSubscriptionAdapter) {
      ESPRMMatterBase.ESPMatterSubscriptionAdapter = config.matterSubscriptionAdapter;

      ESPRMMatterBase.matterSubscriptionChannel = new MatterSubscriptionChannel(
        config.matterSubscriptionAdapter
      );
    }

    if (config.matterLocalDiscoveryAdapter) {
      ESPRMMatterBase.ESPMatterLocalDiscoveryAdapter =
        config.matterLocalDiscoveryAdapter;
    }

    if (config.clusterConfig) {
      registerClusterConfig(config.clusterConfig);
    }
  }

  /**
   * Initialize Matter subscription channel.
   * Registers the Matter subscription channel with the base SDK's subscription manager.
   * This should be called after configure() if you want to enable Matter subscriptions.
   * 
   * @throws Error if Matter subscription adapter was not configured
   * 
   * @example
   * ```typescript
   * ESPRMMatterBase.configure({
   *   // ... config
   *   matterSubscriptionAdapter: myAdapter
   * });
   * 
   * await ESPRMMatterBase.initializeMatterSubscription();
   * ```
   */
  public static async initializeMatterSubscription(): Promise<void> {
    if (!ESPRMMatterBase.matterSubscriptionChannel) {
      throw new Error(
        "Matter subscription adapter not configured. Please provide matterSubscriptionAdapter in the configuration."
      );
    }

    const subscriptionManager = (ESPRMBase as any).subscriptionManager;
    if (!subscriptionManager) {
      throw new Error(
        "Subscription manager not available. Requires @espressif/rainmaker-base-sdk 2.2+ for Matter subscriptions."
      );
    }
    await subscriptionManager.registerChannel(
      ESPRMMatterBase.matterSubscriptionChannel
    );
  }

  /**
   * Get the Matter subscription channel instance.
   * 
   * @returns The Matter subscription channel, or undefined if not configured
   */
  public static getMatterSubscriptionChannel(): MatterSubscriptionChannel | undefined {
    return ESPRMMatterBase.matterSubscriptionChannel;
  }

}

/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMBase, ESPTransportMode, ESPRMUser } from "@espressif/rainmaker-base-sdk";
import {
  ESPRMMatterBaseConfig,
  ESPMatterAdapterInterface,
} from "./types/input";
import { ESPMatterControlAdapterInterface } from "./services/ESPMatterTransport/ESPMatterControlAdapterInterface";
import { ESPRMMatterValidationError } from "./utils/error/ESPRMMatterValidationError";
import { MatterValidationErrorCodes, MatterSubscriptionChannelIds } from "./utils/constants";
import { MatterSubscriptionChannel, type ESPMatterAdapter as ESPMatterSubscriptionAdapter } from "./services/ESPMatterSubscriptionChannel";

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
   * The transport key used for Matter local control.
   * This key is added to transportOrder and used in availableTransports/customTransportManagers.
   */
  static readonly MATTER_LOCAL_TRANSPORT_KEY = "matter_local";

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
   * Automatically configures transport order to include Matter local transport:
   * ["matter_local", "local", "cloud"]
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

    if (config.matterAdapter) {
      ESPRMMatterBase.ESPMatterAdapter = config.matterAdapter;
    }

    if (config.matterControlAdapter) {
      ESPRMMatterBase.ESPMatterControlAdapter = config.matterControlAdapter;
    }

    if (config.matterSubscriptionAdapter) {
      ESPRMMatterBase.ESPMatterSubscriptionAdapter = config.matterSubscriptionAdapter;

      ESPRMMatterBase.matterSubscriptionChannel = new MatterSubscriptionChannel(
        config.matterSubscriptionAdapter,
        (nodeId: string) => ESPRMMatterBase.getFabricIdForNode(nodeId)
      );
    }

    // Bypass setTransportOrder validation - matter_local is a custom transport key
    // not in the base SDK's ESPTransportMode enum
    (ESPRMBase as any).transportOrder = [
      ESPRMMatterBase.MATTER_LOCAL_TRANSPORT_KEY,
      ESPTransportMode.local,
      ESPTransportMode.cloud,
    ];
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

  /**
   * Get the fabric ID for a specific node.
   * This looks up the node's fabric from the user's groups and fabrics.
   * 
   * @param nodeId - The node ID to get fabric ID for
   * @returns Promise that resolves to the fabric ID
   * @throws Error if node is not found or doesn't belong to a Matter fabric
   */
  public static async getFabricIdForNode(nodeId: string): Promise<string> {
    const user = await ESPRMMatterBase.getAuthInstance().getLoggedInUser() as ESPRMUser;

    if (!user) {
      throw new Error("No logged in user found");
    }

    let response = await user.getGroupsAndFabrics({
      withNodeList: true,
    });

    for (const fabric of response.fabrics) {
      if (fabric.nodes?.includes(nodeId) && fabric.fabricId) {
        return fabric.fabricId;
      }
    }

    while (response.hasNext && response.fetchNext) {
      response = await response.fetchNext();

      for (const fabric of response.fabrics) {
        if (fabric.nodes?.includes(nodeId) && fabric.fabricId) {
          return fabric.fabricId;
        }
      }
    }

    throw new Error(
      `Node ${nodeId} is not found in any Matter fabric or fabric ID is not available.`
    );
  }

}

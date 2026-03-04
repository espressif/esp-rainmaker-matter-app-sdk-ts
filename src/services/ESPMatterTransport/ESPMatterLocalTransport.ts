/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  ESPRMNode,
  ESPAPIResponse,
  ESPTransportInterface,
} from "@espressif/rainmaker-base-sdk";
import { ESPRMMatterBase } from "../../ESPRMMatterBase";

/**
 * Matter local transport that implements the base SDK's ESPTransportInterface.
 *
 * This transport translates Rainmaker-style param operations to Matter cluster commands.
 * It allows Matter devices to be controlled using the same API as Rainmaker devices.
 *
 * Example param to cluster mapping:
 * - { "Light": { "Power": true } } → OnOff cluster on() command
 * - { "Light": { "Brightness": 50 } } → LevelControl cluster moveToLevel() command
 *
 * Usage:
 * ```typescript
 * // Register as custom transport
 * node.customTransportManagers = {
 *   "matter_local": new ESPMatterLocalTransport(matterNodeId, endpoint)
 * };
 *
 * // Add to available transports when discovered
 * node.availableTransports["matter_local"] = {
 *   type: "matter_local",
 *   metadata: { matterNodeId, ipAddress, port }
 * };
 * ```
 */
class ESPMatterLocalTransport implements ESPTransportInterface {
  /** Matter Node ID (hex string). */
  private matterNodeId: string;

  /** Default endpoint ID for cluster operations. */
  private endpoint: number;

  /** IP address of the Matter device (optional, for future use). */
  public ipAddress?: string;

  /** Port of the Matter device (optional, for future use). */
  public port?: number;

  /**
   * Creates an instance of ESPMatterLocalTransport.
   *
   * @param matterNodeId - The Matter Node ID (hex string)
   * @param endpoint - The endpoint ID (defaults to 1)
   * @param ipAddress - Optional IP address of the device
   * @param port - Optional port of the device
   */
  constructor(
    matterNodeId: string,
    endpoint: number = 1,
    ipAddress?: string,
    port?: number
  ) {
    this.matterNodeId = matterNodeId;
    this.endpoint = endpoint;
    this.ipAddress = ipAddress;
    this.port = port;
  }

  /**
   * Sets a parameter value on the Matter device.
   *
   * Translates Rainmaker-style param payload to Matter cluster commands.
   *
   * @param payload - The payload containing parameters to set.
   *   Format: { "deviceName": { "paramName": value } }
   * @param nodeRef - Optional reference to the ESPRMNode instance.
   * @returns A promise that resolves to the API response.
   */
  async setParam(
    payload: Record<string, any>,
    _nodeRef?: ESPRMNode
  ): Promise<ESPAPIResponse> {
    const adapter = ESPRMMatterBase.ESPMatterControlAdapter;
    if (!adapter) {
      return {
        status: "failure",
        description: "Matter control adapter not configured",
      };
    }

    try {
      // Parse the payload to extract param values
      // Payload format: { "deviceName": { "paramName": value } }
      for (const deviceName of Object.keys(payload)) {
        const deviceParams = payload[deviceName];

        for (const paramName of Object.keys(deviceParams)) {
          const value = deviceParams[paramName];

          // Map param to Matter cluster command
          const result = await this._executeClusterCommand(
            paramName,
            value,
            adapter
          );

          if (!result.success) {
            return {
              status: "failure",
              description: result.error || "Cluster command failed",
            };
          }
        }
      }

      return { status: "success", description: "Parameters set successfully" };
    } catch (error) {
      return {
        status: "failure",
        description: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Gets parameter values from the Matter device.
   *
   * Reads Matter cluster attributes and translates to Rainmaker-style params.
   *
   * @param payload - The payload specifying which parameters to get.
   * @param nodeRef - Optional reference to the ESPRMNode instance.
   * @returns A promise that resolves to the parameter values.
   */
  async getParams(
    _payload: Record<string, any>,
    _nodeRef?: ESPRMNode
  ): Promise<Record<string, any>> {
    const adapter = ESPRMMatterBase.ESPMatterControlAdapter;
    if (!adapter) {
      return {};
    }

    try {
      const result: Record<string, any> = {};

      // Read OnOff state
      if (adapter.getOnOffState) {
        const onOffState = await adapter.getOnOffState(
          this.matterNodeId,
          this.endpoint
        );
        result["Power"] = onOffState;
      }

      // Read Level if supported
      if (adapter.getLevel) {
        try {
          const level = await adapter.getLevel(this.matterNodeId, this.endpoint);
          // Convert 0-254 to 0-100
          const levelNum = typeof level === "number" ? level : Number(level);
          result["Brightness"] = Math.round((levelNum / 254) * 100);
        } catch {
          // Level control might not be supported
        }
      }

      return result;
    } catch (error) {
      return {};
    }
  }

  /**
   * Executes a Matter cluster command based on the param name and value.
   *
   * @param paramName - The Rainmaker param name (e.g., "Power", "Brightness")
   * @param value - The value to set
   * @param adapter - The Matter control adapter
   * @returns Promise resolving to the command result
   */
  private async _executeClusterCommand(
    paramName: string,
    value: any,
    adapter: any
  ): Promise<{ success: boolean; error?: string }> {
    const normalizedParamName = paramName.toLowerCase();

    // Map common Rainmaker param names to Matter clusters
    switch (normalizedParamName) {
      case "power":
      case "on":
      case "state":
        // OnOff cluster
        if (value === true || value === 1 || value === "on") {
          return adapter.turnOn(this.matterNodeId, this.endpoint);
        } else {
          return adapter.turnOff(this.matterNodeId, this.endpoint);
        }

      case "brightness":
      case "level":
        // LevelControl: value 0-100 → Matter 0-254
        const level = Math.round((Number(value) / 100) * 254);
        return adapter.setLevel(this.matterNodeId, this.endpoint, level);

      case "hue":
        // ColorControl hue: 0-360 → Matter 0-254
        const hue = Math.round((Number(value) / 360) * 254);
        return adapter.setHueSaturation(
          this.matterNodeId,
          this.endpoint,
          hue,
          254
        );

      case "saturation":
        // ColorControl saturation: 0-100 → Matter 0-254
        const saturation = Math.round((Number(value) / 100) * 254);
        return adapter.setHueSaturation(
          this.matterNodeId,
          this.endpoint,
          0,
          saturation
        );

      case "colortemperature":
      case "cct":
        // ColorControl colour temperature (mireds)
        return adapter.setColorTemperature(
          this.matterNodeId,
          this.endpoint,
          Number(value)
        );

      default:
        return {
          success: false,
          error: `Unknown param: ${paramName}`,
        };
    }
  }

  /**
   * Updates the Matter Node ID.
   *
   * @param matterNodeId - The new Matter Node ID
   */
  setMatterNodeId(matterNodeId: string): void {
    this.matterNodeId = matterNodeId;
  }

  /**
   * Updates the endpoint ID.
   *
   * @param endpoint - The new endpoint ID
   */
  setEndpoint(endpoint: number): void {
    this.endpoint = endpoint;
  }

  /**
   * Updates the IP address and port.
   *
   * @param ipAddress - The IP address
   * @param port - The port
   */
  setAddress(ipAddress: string, port: number): void {
    this.ipAddress = ipAddress;
    this.port = port;
  }
}

export { ESPMatterLocalTransport };


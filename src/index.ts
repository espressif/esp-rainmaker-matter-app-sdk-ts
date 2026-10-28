/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

export * from "@espressif/rainmaker-base-sdk";

import "./ESPRMMatterNode";
import "./methods/export";

export { ESPRMMatterBase } from "./ESPRMMatterBase";
export { ESPRMFabric } from "./ESPRMFabric";
export { ESPRMMatterCommissioningRequest } from "./ESPRMMatterCommissioningRequest";
export { ESPRMMatterNode } from "./ESPRMMatterNode";
export { ESPRMMatterDevice } from "./ESPRMMatterDevice";
export { ESPRMMatterDeviceParam } from "./ESPRMMatterDeviceParam";
export { ESPRMMatterNodeStorage } from "./storage/ESPRMMatterNodeStorage";

// Exports interfaces, enums, and classes with augmented methods
export * from "./types";
// Export Matter transport interfaces (adapters)
export * from "./services/ESPMatterTransport";
// Export Matter subscription channel and related types
export * from "./services/ESPMatterSubscriptionChannel";
// Exports constants, validators, and error classes
export * from "./utils/export";
export {
  registerClusterConfig,
  setClusterConfig,
  getClusterConfig,
  clearClusterConfig,
  getClusterRegistryEntry,
  encodeClusterParamValue,
} from "./config/clusterRegistry";
export type {
  ClusterParamOption,
  ClusterParamResolver,
  ClusterParamDefinition,
  ClusterRegistryEntry,
  ClusterConfigMap,
  XyColorComponent,
} from "./config/cluster.types";
export { MATTER_PARAM_VALUE_UNKNOWN } from "./config/cluster.types";

// XY-compound color backing
export {
  hueSaturationToMatterXy,
  matterXyToHueSaturation,
  MATTER_XY_SCALE,
  MATTER_XY_MAX,
} from "./utils/colorXy";
export { clearXyColorStateMemory } from "./services/ESPRMMatterHelpers/XyColorControl";

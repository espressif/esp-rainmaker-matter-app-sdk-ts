/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMMatterMetadataInterface } from "./output";

/**
 * Enum representing Matter node types.
 * - `pure_matter`: A pure Matter device (not running Rainmaker firmware)
 * - `rainmaker_matter`: A Rainmaker device with Matter support
 */
enum ESPRMMatterNodeType {
  pureMatter = "pure_matter",
  rainmakerMatter = "rainmaker_matter",
}

/**
 * Common Matter cluster IDs used in device control and information retrieval.
 * These IDs are defined in the Matter specification.
 */
enum ESPRMMatterClusterId {
  // Utility Clusters (Endpoint 0)
  Descriptor = 29,
  AccessControl = 31,
  BasicInformation = 40,
  GeneralCommissioning = 48,
  NetworkCommissioning = 49,
  GeneralDiagnostics = 51,
  AdministratorCommissioning = 60,
  OperationalCredentials = 62,
  GroupKeyManagement = 63,

  // Application Clusters
  Identify = 3,
  Groups = 4,
  OnOff = 6,
  LevelControl = 8,
  ColorControl = 768,
  DoorLock = 257,
  WindowCovering = 258,
  Thermostat = 513,
  FanControl = 514,
  TemperatureMeasurement = 1026,
  RelativeHumidityMeasurement = 1029,
  OccupancySensing = 1030,
  BallastConfiguration = 769,
  ElectricalMeasurement = 2820,
}

/** Matter device type IDs (Matter spec). */
enum ESPRMMatterDeviceType {
  OnOffLight = 256,
  DimmableLight = 257,
  LightBulb = 269,
  BulbRGB = 268,
  Switch = 259,
  Outlet = 266,
  DimmablePluginUnit = 267,
  ContactSensor = 21,
  LightSensor = 262,
  OccupancySensor = 263,
  TemperatureSensor = 770,
  HumiditySensor = 775,
  DoorLock = 10,
  DoorLockController = 11,
  WindowCovering = 514,
  WindowCoveringController = 515,
  Thermostat = 769,
  HeatingCoolingUnit = 768,
  Fan = 43,
  AirPurifier = 45,
  AirQualitySensor = 44,
  Speaker = 34,
  VideoPlayer = 35,
  CastingVideoPlayer = 36,
}

/**
 * Interface representing a Matter endpoint with its clusters.
 */
interface ESPRMMatterEndpointInterface {
  /** The endpoint ID (0 is root, 1+ are application endpoints). */
  endpointId: number;

  /** Server cluster IDs available on this endpoint. */
  serverClusters: number[];

  /** Client cluster IDs available on this endpoint. */
  clientClusters: number[];

  /** The primary device type of this endpoint (if available). */
  deviceType?: number;
}

/**
 * Interface for ESPRMMatterNode class.
 * Extends basic node properties with Matter-specific data.
 */
interface ESPRMMatterNodeInterface {
  /** Rainmaker node ID (cloud identifier). */
  id: string;

  /** Matter Node ID (64-bit hex string, used for local control). */
  matterNodeId?: string;

  /** Fabric ID this node belongs to. */
  fabricId?: string;

  /** Node type: pure_matter or rainmaker_matter. */
  nodeType: ESPRMMatterNodeType;

  /** Device name from Matter Basic Information cluster. */
  matterDeviceName?: string;

  /** Matter device type ID. */
  matterDeviceType?: number;

  /** Whether the node is connected to cloud. */
  isConnected: boolean;

  /** Whether the node is reachable locally via Matter. */
  isLocallyReachable: boolean;

  /** List of Matter endpoints. */
  endpoints: ESPRMMatterEndpointInterface[];

  /** Raw Matter metadata from API. */
  matterMetadata?: ESPRMMatterMetadataInterface;

  /** Role of the user for this node. */
  role?: string;

  /** Whether this is the primary user. */
  isPrimaryUser?: boolean;
}

export {
  ESPRMMatterNodeType,
  ESPRMMatterClusterId,
  ESPRMMatterDeviceType,
  ESPRMMatterEndpointInterface,
  ESPRMMatterNodeInterface,
};


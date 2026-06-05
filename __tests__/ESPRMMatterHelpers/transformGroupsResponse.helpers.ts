/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMDevice, ESPRMDeviceParam, ESPRMNode } from "@espressif/rainmaker-base-sdk";
import { ESPRMMatterDevice } from "../../src/ESPRMMatterDevice";
import { ESPRMMatterDeviceParam } from "../../src/ESPRMMatterDeviceParam";
import { ESPRMMatterNode } from "../../src/ESPRMMatterNode";

function findDevice(
  node: ESPRMNode | ESPRMMatterNode,
  deviceName: string
): ESPRMDevice | ESPRMMatterDevice | undefined {
  return node.nodeConfig?.devices.find((device) => device.name === deviceName);
}

function findParam(
  device: ESPRMDevice | ESPRMMatterDevice | undefined,
  type: string
): ESPRMDeviceParam | ESPRMMatterDeviceParam | undefined {
  return device?.params?.find(
    (param) => param.type === type || param.name === type
  );
}

function findMatterParam(
  device: ESPRMMatterDevice | undefined,
  type: string
): ESPRMMatterDeviceParam | undefined {
  return device?.params?.find(
    (param) => param.type === type || param.name === type
  );
}

export { findDevice, findParam, findMatterParam };

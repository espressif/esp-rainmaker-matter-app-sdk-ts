/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMMatterDevice } from "../../ESPRMMatterDevice";
import { ESPRMMatterDeviceParam } from "../../ESPRMMatterDeviceParam";

declare module "../../ESPRMMatterDevice" {
  interface ESPRMMatterDevice {
    getPrimaryParam(): ESPRMMatterDeviceParam | undefined;
  }
}

ESPRMMatterDevice.prototype.getPrimaryParam = function ():
  | ESPRMMatterDeviceParam
  | undefined {
  return this.primaryParam;
};

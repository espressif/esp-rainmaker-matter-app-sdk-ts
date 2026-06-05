/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMMatterDevice } from "../../ESPRMMatterDevice";
import { ESPRMMatterDeviceParam } from "../../ESPRMMatterDeviceParam";

declare module "../../ESPRMMatterDevice" {
  interface ESPRMMatterDevice {
    /**
     * Returns Matter endpoint parameters (values populated at transform time).
     */
    getParams(): Promise<ESPRMMatterDeviceParam[]>;
  }
}

ESPRMMatterDevice.prototype.getParams = async function (): Promise<
  ESPRMMatterDeviceParam[]
> {
  return this.params ?? [];
};

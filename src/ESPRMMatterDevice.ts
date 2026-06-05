/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  ESPRMDevice,
  ESPRMDeviceInterface,
  ESPRMNode,
} from "@espressif/rainmaker-base-sdk";
import { ESPRMMatterDeviceParam } from "./ESPRMMatterDeviceParam";
import { parseHexId } from "./services/ESPRMMatterHelpers/TransformMatterNodeDetails/MatterParamCommon";

/**
 * Matter endpoint device — extends {@link ESPRMDevice} for endpoint-mapped devices (e.g. `0x1`).
 */
export class ESPRMMatterDevice extends ESPRMDevice {
  /** Parsed endpoint id from device `type` / `name` (hex, e.g. `0x1` → 1). */
  endpointId?: number;

  constructor(data: ESPRMDeviceInterface, nodeRef: ESPRMNode) {
    super(data, nodeRef);
    this.endpointId = parseHexId(this.type) ?? parseHexId(this.name);
  }

  declare params?: ESPRMMatterDeviceParam[];
  declare primaryParam?: ESPRMMatterDeviceParam;
}

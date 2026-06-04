/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMMatterDeviceParam } from "../../ESPRMMatterDeviceParam";
import { ESPRMMatterBase } from "../../ESPRMMatterBase";
import { ESPRMMatterNode } from "../../ESPRMMatterNode";

declare module "../../ESPRMMatterDeviceParam" {
  interface ESPRMMatterDeviceParam {
    /**
     * Reads the current cluster value via {@link ESPRMMatterBase.ESPMatterControlAdapter}.
     */
    getValue(): Promise<ESPRMMatterDeviceParam>;
  }
}

ESPRMMatterDeviceParam.prototype.getValue = async function (): Promise<
  ESPRMMatterDeviceParam
> {
  const adapter = ESPRMMatterBase.ESPMatterControlAdapter;
  const node = this.nodeRef.deref() as ESPRMMatterNode;
  const matterNodeId = node.matterNodeId!;

  const result = await adapter.read(
    matterNodeId,
    this.endpointId!,
    this.clusterId!,
    this.matterAttributeId ?? 0,
  );
  if (!result.success) {
    throw new Error(result.error ?? "Matter attribute read failed");
  }

  this.value = this.resolver
    ? this.resolver.decodeValue(result.value, this.rawModes)
    : result.value;

  return this;
};

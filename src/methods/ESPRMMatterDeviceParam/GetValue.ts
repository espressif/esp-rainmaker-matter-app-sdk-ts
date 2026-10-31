/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMMatterDeviceParam } from "../../ESPRMMatterDeviceParam";
import { ESPRMMatterNode } from "../../ESPRMMatterNode";
import { executeMatterControl } from "../../services/ESPMatterTransport";
import { readXyColorParam } from "../../services/ESPRMMatterHelpers/XyColorControl";
import { MatterControlOperations } from "../../utils/constants";

declare module "../../ESPRMMatterDeviceParam" {
  interface ESPRMMatterDeviceParam {
    /**
     * Reads the current cluster value via the Matter transport delegate.
     */
    getValue(): Promise<ESPRMMatterDeviceParam>;
  }
}

ESPRMMatterDeviceParam.prototype.getValue = async function (): Promise<
  ESPRMMatterDeviceParam
> {
  const node = this.nodeRef.deref() as ESPRMMatterNode;
  const matterNodeId = node.matterNodeId!;

  // XY-backed color param: the value derives from the CurrentX/CurrentY pair;
  // the pair read updates this param and its sibling component together.
  if (this.xyColorComponent !== undefined) {
    await readXyColorParam(this, node);
    return this;
  }

  const result = await executeMatterControl(node, {
    operation: MatterControlOperations.READ,
    matterNodeId,
    endpointId: this.endpointId!,
    clusterId: this.clusterId!,
    attributeId: this.matterAttributeId ?? 0,
  });

  const readResult = result as { value?: unknown } | null;

  this.value = this.resolver
    ? this.resolver.decodeValue(readResult?.value, this.rawModes)
    : readResult?.value;

  return this;
};

/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPAPIResponse } from "@espressif/rainmaker-base-sdk";
import { ESPRMMatterDeviceParam } from "../../ESPRMMatterDeviceParam";
import { ESPRMMatterNode } from "../../ESPRMMatterNode";
import { executeMatterControl } from "../../services/ESPMatterTransport";
import { MatterControlOperations } from "../../utils/constants";

declare module "../../ESPRMMatterDeviceParam" {
  interface ESPRMMatterDeviceParam {
    /**
     * Sets the cluster value via the Matter transport delegate.
     */
    setValue(value: unknown): Promise<ESPAPIResponse>;
  }
}

ESPRMMatterDeviceParam.prototype.setValue = async function (
  value: unknown,
): Promise<ESPAPIResponse> {
  const node = this.nodeRef.deref() as ESPRMMatterNode;
  const matterNodeId = node.matterNodeId!;

  const writeValue =
    this.resolver?.encodeValue(value as string, this.rawModes) ?? value;

  const invokePayload =
    writeValue !== null &&
    typeof writeValue === "object" &&
    !Array.isArray(writeValue)
      ? (writeValue as Record<string, unknown>)
      : undefined;

  const shouldInvoke =
    this.writeAsCommand || this.matterCommandId !== undefined;

  const commandId = shouldInvoke
    ? (this.matterCommandId ??
      (typeof writeValue === "number" ? writeValue : undefined))
    : undefined;

  const response = await executeMatterControl(node, {
    operation: shouldInvoke
      ? MatterControlOperations.INVOKE
      : MatterControlOperations.WRITE,
    matterNodeId,
    endpointId: this.endpointId!,
    clusterId: this.clusterId!,
    attributeId: this.matterAttributeId,
    commandId,
    value: writeValue,
    invokePayload,
    attributeType: shouldInvoke ? undefined : this.dataType,
  });

  this.value = value;

  return response as ESPAPIResponse;
};

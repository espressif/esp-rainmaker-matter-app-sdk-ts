/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPAPIResponse } from "@espressif/rainmaker-base-sdk";
import { ESPRMMatterDeviceParam } from "../../ESPRMMatterDeviceParam";
import { ESPRMMatterBase } from "../../ESPRMMatterBase";
import { ESPRMMatterNode } from "../../ESPRMMatterNode";

declare module "../../ESPRMMatterDeviceParam" {
  interface ESPRMMatterDeviceParam {
    /**
     * Sets the cluster value via {@link ESPRMMatterBase.ESPMatterControlAdapter}.
     */
    setValue(value: unknown): Promise<ESPAPIResponse>;
  }
}

ESPRMMatterDeviceParam.prototype.setValue = async function (
  value: unknown,
): Promise<ESPAPIResponse> {
  const node = this.nodeRef.deref() as ESPRMMatterNode;
  const matterNodeId = node.matterNodeId!;

  // Resolver encode value
  const writeValue =
    this.resolver?.encodeValue(value as string, this.rawModes) ?? value;

  const adapter = ESPRMMatterBase.ESPMatterControlAdapter;

  const invokePayload =
    writeValue !== null &&
    typeof writeValue === "object" &&
    !Array.isArray(writeValue)
      ? (writeValue as Record<string, unknown>)
      : undefined;

  const shouldInvoke =
    this.writeAsCommand || this.matterCommandId !== undefined;

  if (shouldInvoke) {
    const commandId =
      this.matterCommandId ??
      (typeof writeValue === "number" ? writeValue : undefined);
    if (commandId === undefined) {
      throw new Error(
        "Matter command invoke requires matterCommandId or a numeric command id from encodeValue.",
      );
    }
    const result = await adapter.invoke(
      matterNodeId,
      this.endpointId!,
      this.clusterId!,
      commandId,
      invokePayload,
    );
    if (!result.success) {
      throw new Error(result.error ?? "Matter command invoke failed");
    }
  } else if (this.matterAttributeId !== undefined) {
    const result = await adapter.write(
      matterNodeId,
      this.endpointId!,
      this.clusterId!,
      this.matterAttributeId,
      writeValue,
    );
    if (!result.success) {
      throw new Error(result.error ?? "Matter attribute write failed");
    }
  } else {
    throw new Error(
      "Cannot set value: param is missing matterAttributeId, matterCommandId, or writeAsCommand metadata.",
    );
  }

  this.value = value;

  return {
    status: "success",
    description: "Matter cluster param set via Matter control adapter",
  };
};

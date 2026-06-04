/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMService, ESPRMServiceParam } from "@espressif/rainmaker-base-sdk";
import { ESPRMMatterBase } from "../../ESPRMMatterBase";
import { ESPRMMatterNode } from "../../ESPRMMatterNode";
import { MatterDeviceParamFields } from "../../services/ESPRMMatterHelpers/TransformMatterNodeDetails/MatterParamCommon";

declare module "@espressif/rainmaker-base-sdk/ESPRMService" {
  interface ESPRMService {
    /**
     * Returns a Matter service param with a live value from the control adapter.
     */
    getParam(type: string): Promise<ESPRMServiceParam | undefined>;
  }
}

ESPRMService.prototype.getParam = async function (
  type: string
): Promise<ESPRMServiceParam | undefined> {
  const param = this.params?.find((entry) => entry.type === type) as
    | (ESPRMServiceParam & MatterDeviceParamFields)
    | undefined;
  if (!param) {
    return undefined;
  }

  const node = this.nodeRef.deref();
  if (!node) {
    throw new Error("Node reference is no longer valid. Refresh the device list.");
  }

  const matterNodeId = (node as ESPRMMatterNode).matterNodeId;
  const { clusterId, endpointId } = param;
  if (!matterNodeId || endpointId === undefined || clusterId === undefined) {
    return param;
  }

  const adapter = ESPRMMatterBase.ESPMatterControlAdapter;
  if (!adapter) {
    throw new Error(
      "Matter control adapter not configured. Pass matterControlAdapter in ESPRMMatterBase.configure()."
    );
  }

  const result = await adapter.read(
    matterNodeId,
    endpointId,
    clusterId,
    0
  );
  if (!result.success) {
    throw new Error(result.error ?? "Matter attribute read failed");
  }

  param.value = result.value;

  return param;
};

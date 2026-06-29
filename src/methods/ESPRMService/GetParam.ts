/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMService, ESPRMServiceParam } from "@espressif/rainmaker-base-sdk";
import { ESPRMMatterNode } from "../../ESPRMMatterNode";
import { MatterDeviceParamFields } from "../../services/ESPRMMatterHelpers/TransformMatterNodeDetails/MatterParamCommon";
import { executeMatterControl } from "../../services/ESPMatterTransport";
import { MatterControlOperations } from "../../utils/constants";

declare module "@espressif/rainmaker-base-sdk/ESPRMService" {
  interface ESPRMService {
    /**
     * Returns a Matter service param with a live value from the transport delegate.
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

  const result = await executeMatterControl(node, {
    operation: MatterControlOperations.READ,
    matterNodeId,
    endpointId,
    clusterId,
    attributeId: 0,
  });

  const readResult = result as { value?: unknown } | null;
  param.value = readResult?.value;

  return param;
};

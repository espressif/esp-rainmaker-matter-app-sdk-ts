/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMNode } from "@espressif/rainmaker-base-sdk";
import { ESPRMMatterBase } from "../../ESPRMMatterBase";
import {
  MatterControlErrorCodes,
  MatterControlOperations,
} from "../../utils/constants";
import {
  ESPMatterAttributeReadResult,
  ESPMatterControlResult,
} from "./ESPMatterControlAdapterInterface";
import type { MatterControlRequest } from "../../types/io/input";
import type { MatterControlResult } from "../../types/io/output";
import {
  matterControlResponseHandler,
  throwMatterControlError,
} from "./matterControlResponseHandler";

async function matterLocalControlHandler(
  _node: ESPRMNode,
  request: MatterControlRequest
): Promise<MatterControlResult> {
  const adapter = ESPRMMatterBase.ESPMatterControlAdapter;
  if (!adapter) {
    throwMatterControlError(
      MatterControlErrorCodes.MISSING_MATTER_CONTROL_ADAPTER,
      request.operation
    );
  }

  const {
    operation,
    matterNodeId,
    endpointId,
    clusterId,
    attributeId,
    commandId,
    value,
    invokePayload,
  } = request;

  // Fails here, not in the platform module, which rejects a missing id.
  if (!matterNodeId) {
    throwMatterControlError(
      MatterControlErrorCodes.MISSING_MATTER_NODE_ID,
      operation
    );
  }

  let result: ESPMatterControlResult | ESPMatterAttributeReadResult;

  switch (operation) {
    case MatterControlOperations.READ:
      result = await adapter.read(
        matterNodeId,
        endpointId,
        clusterId,
        attributeId ?? 0
      );
      break;

    case MatterControlOperations.WRITE:
      if (attributeId === undefined) {
        throwMatterControlError(
          MatterControlErrorCodes.MISSING_ATTRIBUTE_ID,
          operation
        );
      }
      result = await adapter.write(
        matterNodeId,
        endpointId,
        clusterId,
        attributeId,
        value
      );
      break;

    case MatterControlOperations.INVOKE:
      if (commandId === undefined) {
        throwMatterControlError(
          MatterControlErrorCodes.MISSING_COMMAND_ID,
          operation
        );
      }
      result = await adapter.invoke(
        matterNodeId,
        endpointId,
        clusterId,
        commandId,
        invokePayload
      );
      break;

    default:
      throwMatterControlError(
        MatterControlErrorCodes.UNSUPPORTED_OPERATION,
        operation
      );
  }

  return matterControlResponseHandler(operation, result);
}

export { matterLocalControlHandler };

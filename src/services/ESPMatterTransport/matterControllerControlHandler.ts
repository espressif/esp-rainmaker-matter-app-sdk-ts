/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMAuth, ESPRMBase, ESPRMNode } from "@espressif/rainmaker-base-sdk";
import {
  MatterControlErrorCodes,
  MatterControlOperations,
  MatterControlSuccessMessages,
  MatterControllerCmdRespDefaults,
  MatterStatusTypes,
} from "../../utils/constants";
import { matterControlErrorMessages } from "../../utils/error/errorMessages";
import type {
  MatterControllerTransportMetadata,
  MatterControlRequest,
} from "../../types/io/input";
import type { MatterControlResult } from "../../types/io/output";
import { buildControllerCmdRespPayload } from "./toControllerDataRequest";
import { pollCmdRespRequest } from "./pollCmdRespRequest";
import {
  assertControllerWriteInvokeSuccess,
  parseControllerReadValue,
} from "./parseControllerCmdRespResult";

type MatterControlErrorCode = keyof typeof matterControlErrorMessages;

const LOG_PREFIX = "[MatterControllerControl]";

function throwMatterControlError(code: MatterControlErrorCode): never {
  throw new Error(matterControlErrorMessages[code]);
}

function parseControllerMetadata(
  metadata: Record<string, unknown>
): MatterControllerTransportMetadata {
  const { controllerNodeId, timeoutSeconds } = metadata;

  if (typeof controllerNodeId !== "string" || !controllerNodeId.trim()) {
    throwMatterControlError(MatterControlErrorCodes.MISSING_CONTROLLER_TRANSPORT);
  }

  const parsed: MatterControllerTransportMetadata = {
    controllerNodeId: controllerNodeId.trim(),
  };

  if (
    typeof timeoutSeconds === "number" &&
    Number.isFinite(timeoutSeconds) &&
    timeoutSeconds > 0
  ) {
    parsed.timeoutSeconds = timeoutSeconds;
  }

  return parsed;
}

function logDebug(message: string, payload?: unknown): void {
  if (!ESPRMBase.isLoggingEnabled) {
    return;
  }
  if (payload !== undefined) {
    console.log(LOG_PREFIX, message, payload);
  } else {
    console.log(LOG_PREFIX, message);
  }
}

/**
 * Built-in matter_controller transport: create RainMaker cmd-resp, poll until
 * done, parse CLI-parity response_data (read_results / responses).
 */
async function matterControllerControlHandler(
  _node: ESPRMNode,
  request: MatterControlRequest
): Promise<MatterControlResult> {
  const { controllerNodeId, timeoutSeconds } = parseControllerMetadata(
    request.transportMetadata
  );
  const timeout =
    timeoutSeconds ?? MatterControllerCmdRespDefaults.TIMEOUT_SECONDS;

  if (request.operation === MatterControlOperations.WRITE) {
    if (request.attributeId === undefined) {
      throwMatterControlError(MatterControlErrorCodes.MISSING_ATTRIBUTE_ID);
    }
  } else if (request.operation === MatterControlOperations.READ) {
    if (request.attributeId === undefined) {
      throwMatterControlError(MatterControlErrorCodes.MISSING_ATTRIBUTE_ID);
    }
  } else if (request.operation === MatterControlOperations.INVOKE) {
    if (request.commandId === undefined) {
      throwMatterControlError(MatterControlErrorCodes.MISSING_COMMAND_ID);
    }
  } else {
    throwMatterControlError(MatterControlErrorCodes.UNSUPPORTED_OPERATION);
  }

  const user = await new ESPRMAuth().getLoggedInUser();
  if (!user) {
    throwMatterControlError(MatterControlErrorCodes.MISSING_USER_SESSION);
  }

  const { cmdId, data } = buildControllerCmdRespPayload(request);
  logDebug("createCmdRespRequest", { controllerNodeId, cmdId, data });

  const createResponse = await user.createCmdRespRequest({
    nodeIds: [controllerNodeId],
    cmdId,
    data: data as unknown as Record<string, unknown>,
    timeoutSeconds: timeout,
  });

  const requestId = createResponse.requestId;
  if (!requestId) {
    throwMatterControlError(MatterControlErrorCodes.CMD_RESP_OPERATION_FAILED);
  }

  logDebug("polling cmd-resp", { requestId, controllerNodeId });
  const record = await pollCmdRespRequest(
    user,
    requestId,
    controllerNodeId,
    timeout
  );

  logDebug("cmd-resp complete", {
    requestId,
    status: record.status,
    responseData: record.responseData,
  });

  if (request.operation === MatterControlOperations.READ) {
    return {
      value: parseControllerReadValue(record.responseData, request),
    };
  }

  assertControllerWriteInvokeSuccess(record.responseData, request);
  return {
    status: MatterStatusTypes.SUCCESS,
    description: MatterControlSuccessMessages.PARAM_SET,
  };
}

export { matterControllerControlHandler, parseControllerMetadata };

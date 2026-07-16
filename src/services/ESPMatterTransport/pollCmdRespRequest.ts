/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import type { ESPCmdRespRequest, ESPRMUser } from "@espressif/rainmaker-base-sdk";
import {
  MatterControlErrorCodes,
  MatterControllerCmdRespDefaults,
  MatterControllerCmdRespFailureStatuses,
  MatterControllerCmdRespPendingStatuses,
  MatterStatusTypes,
} from "../../utils/constants";
import { matterControlErrorMessages } from "../../utils/error/errorMessages";

type MatterControlErrorCode = keyof typeof matterControlErrorMessages;

function throwMatterControlError(
  code: MatterControlErrorCode,
  detail?: string
): never {
  const message = matterControlErrorMessages[code];
  throw new Error(detail ? `${message} ${detail}` : message);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isPendingStatus(status: string): boolean {
  return (MatterControllerCmdRespPendingStatuses as readonly string[]).includes(
    status
  );
}

function isFailureStatus(status: string): boolean {
  return (MatterControllerCmdRespFailureStatuses as readonly string[]).includes(
    status
  );
}

/**
 * Polls `user.getCmdRespRequestById` until the request reaches a terminal status.
 * Pending: `requested` | `in_progress`. Success: `success`. Other terminal → throw.
 */
async function pollCmdRespRequest(
  user: ESPRMUser,
  requestId: string,
  controllerNodeId: string,
  timeoutSeconds: number = MatterControllerCmdRespDefaults.TIMEOUT_SECONDS,
  pollIntervalMs: number = MatterControllerCmdRespDefaults.POLL_INTERVAL_MS
): Promise<ESPCmdRespRequest> {
  const deadline = Date.now() + timeoutSeconds * 1000;

  while (true) {
    const records = await user.getCmdRespRequestById(
      requestId,
      controllerNodeId
    );
    const record = records[0];

    if (!record) {
      if (Date.now() >= deadline) {
        throwMatterControlError(MatterControlErrorCodes.CMD_RESP_POLL_TIMEOUT);
      }
      await sleep(pollIntervalMs);
      continue;
    }

    const status = record.status;

    if (status === MatterStatusTypes.SUCCESS) {
      return record;
    }

    if (isFailureStatus(status)) {
      throwMatterControlError(
        MatterControlErrorCodes.CMD_RESP_OPERATION_FAILED,
        `(status=${status}${
          record.statusDescription ? `, ${record.statusDescription}` : ""
        })`
      );
    }

    if (isPendingStatus(status)) {
      if (Date.now() >= deadline) {
        throwMatterControlError(MatterControlErrorCodes.CMD_RESP_POLL_TIMEOUT);
      }
      await sleep(pollIntervalMs);
      continue;
    }

    throwMatterControlError(
      MatterControlErrorCodes.CMD_RESP_OPERATION_FAILED,
      `(unexpected status=${status})`
    );
  }
}

export { pollCmdRespRequest };

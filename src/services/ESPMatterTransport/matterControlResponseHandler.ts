/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  MatterControlErrorCodes,
  MatterControlOperations,
  MatterControlSuccessMessages,
  MatterStatusTypes,
} from "../../utils/constants";
import { matterControlErrorMessages } from "../../utils/error/errorMessages";
import type {
  MatterControlErrorCode,
  MatterControlOperation,
} from "../../types/io/input";
import type { MatterControlResult } from "../../types/io/output";
import {
  ESPMatterAttributeReadResult,
  ESPMatterControlResult,
} from "./ESPMatterControlAdapterInterface";

function throwMatterControlError(
  code: MatterControlErrorCode,
  operation?: string
): never {
  const message = matterControlErrorMessages[code];
  throw new Error(operation ? `[${operation}] ${message}` : message);
}

/**
 * Maps an adapter control result to the transport response.
 * Read failures throw so the dispatcher can try the next transport.
 * Write/invoke always resolve to an {@link ESPAPIResponse}.
 */
function matterControlResponseHandler(
  operation: MatterControlOperation,
  result: ESPMatterControlResult | ESPMatterAttributeReadResult
): MatterControlResult {
  if (operation === MatterControlOperations.READ) {
    if (!result.success) {
      if (result.error) {
        throw new Error(result.error);
      }
      throwMatterControlError(
        MatterControlErrorCodes.OPERATION_FAILED,
        operation
      );
    }
    return { value: (result as ESPMatterAttributeReadResult).value };
  }

  if (!result.success) {
    return {
      status: MatterStatusTypes.FAILED,
      description:
        result.error ??
        `[${operation}] ${matterControlErrorMessages.OPERATION_FAILED}`,
    };
  }

  return {
    status: MatterStatusTypes.SUCCESS,
    description: MatterControlSuccessMessages.PARAM_SET,
  };
}

export { matterControlResponseHandler, throwMatterControlError };

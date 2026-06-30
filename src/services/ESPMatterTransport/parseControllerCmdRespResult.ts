/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { MatterControlErrorCodes } from "../../utils/constants";
import { matterControlErrorMessages } from "../../utils/error/errorMessages";
import type { MatterControlRequest } from "../../types/io/input";
import { formatHexId } from "../ESPRMMatterHelpers/TransformMatterNodeDetails/MatterParamCommon";
import { normalizeMatterNodeId } from "./toControllerDataRequest";

type MatterControlErrorCode = keyof typeof matterControlErrorMessages;

function throwMatterControlError(
  code: MatterControlErrorCode,
  detail?: string
): never {
  const message = matterControlErrorMessages[code];
  throw new Error(detail ? `${message} ${detail}` : message);
}

function normalizeHexComparable(value: string | number): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  const parsed =
    trimmed.toLowerCase().startsWith("0x")
      ? Number.parseInt(trimmed.slice(2), 16)
      : Number.parseInt(trimmed, 10);

  return Number.isFinite(parsed) ? parsed : null;
}

function idsEqual(a: string | number, b: number): boolean {
  const normalized = normalizeHexComparable(a);
  return normalized !== null && normalized === b;
}

interface ControllerReadResultEntry {
  endpoint_id?: string | number;
  cluster_id?: string | number;
  attribute_id?: string | number;
  attribute_value?: unknown;
}

interface ControllerOpResponseEntry {
  matter_endpoint_id?: string;
  matter_node_id?: string;
  status?: string;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }
  return value as Record<string, unknown>;
}

/**
 * Extracts the attribute value for a targeted read from cmd-resp `response_data`.
 */
function parseControllerReadValue(
  responseData: unknown,
  request: MatterControlRequest
): unknown {
  const data = asRecord(responseData);
  if (!data) {
    throwMatterControlError(
      MatterControlErrorCodes.CMD_RESP_OPERATION_FAILED,
      "(missing response_data for read)"
    );
  }

  if (data.status && data.status !== "success") {
    throwMatterControlError(
      MatterControlErrorCodes.CMD_RESP_OPERATION_FAILED,
      `(read status=${String(data.status)})`
    );
  }

  const results = data.read_results;
  if (!Array.isArray(results) || results.length === 0) {
    throwMatterControlError(
      MatterControlErrorCodes.CMD_RESP_OPERATION_FAILED,
      "(empty read_results)"
    );
  }

  const endpointId = request.endpointId;
  const clusterId = request.clusterId;
  const attributeId = request.attributeId ?? 0;

  const match = (results as ControllerReadResultEntry[]).find(
    (entry) =>
      idsEqual(entry.endpoint_id ?? "", endpointId) &&
      idsEqual(entry.cluster_id ?? "", clusterId) &&
      idsEqual(entry.attribute_id ?? "", attributeId)
  );

  if (!match) {
    throwMatterControlError(
      MatterControlErrorCodes.CMD_RESP_OPERATION_FAILED,
      `(no read_results match for ${formatHexId(endpointId)}/${formatHexId(
        clusterId
      )}/${formatHexId(attributeId)})`
    );
  }

  return match.attribute_value;
}

/**
 * Asserts write/invoke cmd-resp `response_data.responses` contains a success entry.
 */
function assertControllerWriteInvokeSuccess(
  responseData: unknown,
  request: MatterControlRequest
): void {
  const data = asRecord(responseData);
  if (!data) {
    throwMatterControlError(
      MatterControlErrorCodes.CMD_RESP_OPERATION_FAILED,
      "(missing response_data for write/invoke)"
    );
  }

  const responses = data.responses;
  if (!Array.isArray(responses) || responses.length === 0) {
    throwMatterControlError(
      MatterControlErrorCodes.CMD_RESP_OPERATION_FAILED,
      "(empty responses)"
    );
  }

  const matterNodeId = normalizeMatterNodeId(request.matterNodeId);
  const endpointHex = formatHexId(request.endpointId);

  const entry =
    (responses as ControllerOpResponseEntry[]).find((item) => {
      const nodeOk =
        !item.matter_node_id ||
        normalizeMatterNodeId(item.matter_node_id) === matterNodeId;
      const endpointOk =
        !item.matter_endpoint_id ||
        idsEqual(item.matter_endpoint_id, request.endpointId) ||
        item.matter_endpoint_id.toLowerCase() === endpointHex.toLowerCase();
      return nodeOk && endpointOk;
    }) ?? (responses[0] as ControllerOpResponseEntry);

  if (entry.status !== "success") {
    throwMatterControlError(
      MatterControlErrorCodes.CMD_RESP_OPERATION_FAILED,
      `(response status=${entry.status ?? "unknown"})`
    );
  }
}

export { parseControllerReadValue, assertControllerWriteInvokeSuccess };

/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { formatHexId } from "../ESPRMMatterHelpers/TransformMatterNodeDetails/MatterParamCommon";
import {
  MatterControlOperations,
  MatterControllerCmdIds,
} from "../../utils/constants";
import type {
  MatterControllerCmdRespPayload,
  MatterControllerDataRequest,
  MatterControlRequest,
} from "../../types/io/input";
import { toTypedAttributeValue } from "./commandFieldsCodec";
import {
  isMatterDataValueStructure,
  isWireReadyCommandFields,
  matterStructureToCommandFields,
} from "./matterStructureToCommandFields";

function normalizeMatterNodeId(id: string): string {
  const trimmed = id.trim();
  if (trimmed.toLowerCase().startsWith("0x")) {
    return `0x${trimmed.slice(2).toUpperCase()}`;
  }

  return `0x${trimmed.toUpperCase()}`;
}

function resolveCommandFields(
  request: MatterControlRequest
): Record<string, number> | undefined {
  const payload = request.invokePayload ?? request.value;

  if (payload === undefined || payload === null) {
    return undefined;
  }

  if (isMatterDataValueStructure(payload)) {
    return matterStructureToCommandFields(payload);
  }

  if (isWireReadyCommandFields(payload)) {
    return payload;
  }

  return undefined;
}

/**
 * Builds the CLI-parity RainMaker cmd-resp `data` payload (no SDK `type` field).
 * Read uses `matter_node_id` + `attribute_paths`; write/invoke use `objects` + `request_payload`.
 */
function toControllerDataRequest(
  request: MatterControlRequest
): MatterControllerDataRequest {
  const matter_node_id = normalizeMatterNodeId(request.matterNodeId);
  const cluster_id = formatHexId(request.clusterId);

  if (request.operation === MatterControlOperations.READ) {
    return {
      matter_node_id,
      attribute_paths: [
        {
          endpoint_id: formatHexId(request.endpointId),
          cluster_id,
          attribute_id: formatHexId(request.attributeId!),
        },
      ],
    };
  }

  const objects = [
    {
      matter_node_id,
      matter_endpoint_id: formatHexId(request.endpointId),
    },
  ];

  if (request.operation === MatterControlOperations.WRITE) {
    return {
      objects,
      request_payload: {
        cluster_id,
        attribute_id: formatHexId(request.attributeId!),
        attribute_value: toTypedAttributeValue(
          request.value,
          request.attributeType
        ),
      },
    };
  }

  return {
    objects,
    request_payload: {
      cluster_id,
      command_id: formatHexId(request.commandId!),
      command_fields: resolveCommandFields(request) ?? {},
    },
  };
}

/**
 * Maps a Matter control request to cmd id + wire `data` for `createCmdRespRequest`.
 */
function buildControllerCmdRespPayload(
  request: MatterControlRequest
): MatterControllerCmdRespPayload {
  const data = toControllerDataRequest(request);

  if (request.operation === MatterControlOperations.READ) {
    return { cmdId: MatterControllerCmdIds.READ, data };
  }

  if (request.operation === MatterControlOperations.WRITE) {
    return { cmdId: MatterControllerCmdIds.WRITE, data };
  }

  return { cmdId: MatterControllerCmdIds.INVOKE, data };
}

export {
  normalizeMatterNodeId,
  toControllerDataRequest,
  buildControllerCmdRespPayload,
};

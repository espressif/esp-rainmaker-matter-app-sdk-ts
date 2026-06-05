/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMNodeConfigInterface } from "@espressif/rainmaker-base-sdk";
import { ESPRMMatterMetadataInterface } from "../../../types/io/output";
import { isMatterNode } from "../../../utils/matterNodeUtils";
import {
  ESPRMMatterNodeType,
  MatterTransformErrorCodes,
  MatterTransformErrorReasons,
} from "../../../utils/constants";
import { failSafeBuild, logTransformError } from "../../../utils/failSafeBuild";
import { buildESPRMMatterNodeDevices } from "./TransformDevice";
import { buildESPRMMatterNodeServices } from "./TransformService";
import { MatterNodeApiDetails } from "./types";

function buildNodeConfig(
  matterMeta?: ESPRMMatterMetadataInterface
): ESPRMNodeConfigInterface | undefined {
  if (!matterMeta) {
    return undefined;
  }

  const devices =
    failSafeBuild(
      MatterTransformErrorCodes.NODE_CONFIG_DEVICES_TRANSFORM_FAILURE,
      { deviceName: matterMeta.deviceName },
      () => buildESPRMMatterNodeDevices(matterMeta)
    ) ?? [];

  const services =
    failSafeBuild(
      MatterTransformErrorCodes.NODE_CONFIG_SERVICES_TRANSFORM_FAILURE,
      { deviceName: matterMeta.deviceName },
      () => buildESPRMMatterNodeServices(matterMeta)
    ) ?? [];

  if (devices.length === 0 && services.length === 0) {
    return undefined;
  }

  return {
    configVersion: "1.0",
    info: {
      name: matterMeta.deviceName ?? "Matter Device",
      type: ESPRMMatterNodeType.pureMatter,
      model: String(matterMeta.deviceType ?? ""),
      firmwareVersion: matterMeta.softwareVersionString ?? "",
    },
    devices: devices as ESPRMNodeConfigInterface["devices"],
    services: services as ESPRMNodeConfigInterface["services"],
  };
}

/** Builds Matter `nodeConfig` from API node details; returns `null` when not a Matter node. */
function mapMatterNodeData(
  nodeDetails: MatterNodeApiDetails
): ESPRMNodeConfigInterface | null | undefined {
  if (!isMatterNode(nodeDetails)) {
    logTransformError(MatterTransformErrorCodes.UNSUPPORTED_MATTER_NODE_DATA, {
      nodeId: nodeDetails.node_id ?? nodeDetails.id,
      reason: MatterTransformErrorReasons.UNSUPPORTED_MATTER_NODE_DATA,
    });
    return null;
  }

  const matterMeta = nodeDetails.metadata?.Matter as
    | ESPRMMatterMetadataInterface
    | undefined;

  return buildNodeConfig(matterMeta);
}

export { buildNodeConfig, mapMatterNodeData };

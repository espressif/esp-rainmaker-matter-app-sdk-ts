/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMNode } from "@espressif/rainmaker-base-sdk";
import { ESPRMMatterDevice } from "../../../ESPRMMatterDevice";
import { ESPRMMatterDeviceParam } from "../../../ESPRMMatterDeviceParam";
import { ESPRMMatterMetadataInterface } from "../../../types/io/output";
import { MatterClusterSide, MatterTransformErrorCodes } from "../../../utils/constants";
import { formatHexId, parseHexId } from "./MatterParamCommon";
import { failSafeBuildAll } from "../../../utils/failSafeBuild";
import {
  MatterMappedParam,
  clustersToDeviceParams,
} from "./TransformDeviceParam";

interface MatterMappedDevice {
  name: string;
  displayName: string;
  type: string;
  params?: MatterMappedParam[];
}

/**
 * First parseable Matter device type id from a metadata `deviceType` field —
 * a DeviceTypeList array, a scalar number, or a decimal/`0x`-hex string.
 */
function resolveDeviceTypeId(raw: unknown): number | undefined {
  const first = Array.isArray(raw) ? raw[0] : raw;
  if (typeof first === "number" && Number.isFinite(first) && first >= 0) {
    return first;
  }
  if (typeof first !== "string") {
    return undefined;
  }
  const trimmed = first.trim().toLowerCase();
  if (!trimmed) {
    return undefined;
  }
  const parsed = trimmed.startsWith("0x")
    ? parseInt(trimmed.slice(2), 16)
    : parseInt(trimmed, 10);
  return Number.isNaN(parsed) || parsed < 0 ? undefined : parsed;
}

/**
 * Builds {@link ESPRMMatterDevice} instances from Matter metadata.
 * @param node - The node to build the device for.
 * @param device - The device to build.
 * @returns The built device.
 * 
 * @example
 * const node = new ESPRMNode({ id: "123" });
 * const device = { name: "0x1", displayName: "Endpoint 1", type: "0x1" };
 * const matterDevice = buildESPRMMatterNodeDevice(node, device);
 * console.log(matterDevice);
 * // ESPRMMatterDevice
 */
function buildESPRMMatterNodeDevice(
  node: ESPRMNode,
  device: MatterMappedDevice
): ESPRMMatterDevice {
  const matterDevice = new ESPRMMatterDevice(
    {
      name: device.name,
      displayName: device.displayName,
      type: device.type,
    },
    node
  );

  matterDevice.params = device.params?.map(
    (param) => new ESPRMMatterDeviceParam(param, node)
  );

  return matterDevice;
}

/**
 * Builds {@link MatterMappedDevice} instances from Matter metadata.
 * @param matterMeta - The Matter metadata to build devices from.
 * @returns The list of built devices.
 * 
 * @example
 * const matterMeta = {
 *   endpoints: {
 *     "0x1": { clusters: { servers: { "0x6": { attributes: ["0x0"] } } } },
 *   },
 * };
 * const devices = buildESPRMMatterNodeDevices(matterMeta);
 */
function buildESPRMMatterNodeDevices(
  matterMeta: ESPRMMatterMetadataInterface
): MatterMappedDevice[] {
  if (!matterMeta.endpoints) {
    return [];
  }

  const legacyDeviceName = matterMeta.deviceName;

  const devices = failSafeBuildAll(
    MatterTransformErrorCodes.DEVICE_TRANSFORM_FAILURE,
    Object.entries(matterMeta.endpoints),
    ([endpointKey, endpointData]) => {
      const endpointId = parseHexId(endpointKey);
      if (endpointId === undefined || endpointId === 0) {
        return undefined;
      }

      const deviceName = formatHexId(endpointId);
      // Endpoint DeviceTypeList first (iOS writes `deviceType: [269]` per
      // endpoint, Android a scalar), then the legacy node-level field. The
      // decimal id is what `devices.config` matches (`matter:269`); without
      // any id the previous `String(undefined)` produced `matter:undefined`.
      const deviceTypeId =
        resolveDeviceTypeId(endpointData?.deviceType) ??
        resolveDeviceTypeId(matterMeta.deviceType);
      const deviceType =
        deviceTypeId !== undefined ? String(deviceTypeId) : deviceName;
      const deviceParams = [
        ...clustersToDeviceParams(
          endpointData?.clusters?.servers,
          MatterClusterSide.SERVER,
          endpointId,
          deviceName
        ),
        ...clustersToDeviceParams(
          endpointData?.clusters?.clients,
          MatterClusterSide.CLIENT,
          endpointId,
          deviceName
        ),
      ];

      if (deviceParams.length === 0) {
        return undefined;
      }

      return {
        name: deviceName,
        displayName:
          legacyDeviceName && endpointId === 1
            ? legacyDeviceName
            : `Endpoint ${formatHexId(endpointId)}`,
        type: `matter:${deviceType}`,
        endpointId,
        params: deviceParams,
      };
    },
    ([endpointKey]) => ({ endpointKey })
  );

  return devices.sort(
    (left, right) => parseHexId(left.type)! - parseHexId(right.type)!
  );
}

/** Assigns {@link buildESPRMMatterNodeDevice} instances on a Matter node's `nodeConfig`. */
function transformMatterNodeDevices(
  node: ESPRMNode,
  matterMeta?: ESPRMMatterMetadataInterface
): void {
  const devices = buildESPRMMatterNodeDevices(matterMeta ?? {});
  if (devices.length === 0 || !node.nodeConfig) {
    return;
  }

  node.nodeConfig.devices = failSafeBuildAll(
    MatterTransformErrorCodes.DEVICE_INSTANTIATION_FAILURE,
    devices,
    (device) => buildESPRMMatterNodeDevice(node, device),
    (device) => ({ deviceName: device.name, deviceType: device.type })
  );
}

export {
  MatterMappedDevice,
  buildESPRMMatterNodeDevices,
  buildESPRMMatterNodeDevice,
  transformMatterNodeDevices,
};

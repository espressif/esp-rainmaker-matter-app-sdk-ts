/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  buildNodeConfig,
  mapMatterNodeData,
  mapRainMakerNodeData,
  TransformedMatterNodeData,
} from "../../src/services/ESPRMMatterHelpers/TransformMatterNodeDetails";

export type MatterMappedDeviceLike = {
  name: string;
  type: string;
  params?: { type: string; name: string; clusterId?: number; value?: unknown }[];
};

export type MatterMappedServiceParamLike = {
  type: string;
  name: string;
  clusterId?: number;
  serviceName?: string;
  value?: unknown;
};

export function asMatterDevice(device: unknown): MatterMappedDeviceLike {
  return device as MatterMappedDeviceLike;
}

export function asMatterServiceParams(
  params: unknown
): MatterMappedServiceParamLike[] {
  return (params ?? []) as MatterMappedServiceParamLike[];
}

/** Logs full nodeConfig + summary (for inspecting transform output in Jest). */
export function logTransformedMatterNode(
  label: string,
  nodeDetails: Record<string, unknown>
): TransformedMatterNodeData {
  const matterMeta = (nodeDetails.metadata as { Matter?: unknown })?.Matter;
  const nodeConfig = buildNodeConfig(
    matterMeta as Parameters<typeof buildNodeConfig>[0]
  );
  const mappedNodeConfig = mapMatterNodeData(nodeDetails);
  if (mappedNodeConfig === null) {
    throw new Error("Expected mapMatterNodeData to succeed for Matter node fixture");
  }
  const transformed: TransformedMatterNodeData = {
    ...mapRainMakerNodeData(nodeDetails),
    nodeConfig: mappedNodeConfig,
  };

  // eslint-disable-next-line no-console
  console.log(`\n========== ${label} → RainMaker nodeConfig ==========\n`);
  // eslint-disable-next-line no-console
  console.log(JSON.stringify(nodeConfig, null, 2));
  // eslint-disable-next-line no-console
  console.log(`\n========== ${label} (summary) ==========\n`);
  // eslint-disable-next-line no-console
  console.log(
    JSON.stringify(
      {
        id: transformed.id,
        node_type: transformed.node_type,
        role: transformed.role,
        primary: transformed.primary,
        isConnected: transformed.status?.connectivity?.connected,
        deviceCount: transformed.nodeConfig?.devices.length,
        devices: transformed.nodeConfig?.devices.map((d) => {
          const device = asMatterDevice(d);
          return {
            type: device.type,
            name: device.name,
            displayName: (d as { displayName?: string }).displayName,
            paramCount: device.params?.length,
            params: device.params?.map((p) => ({
              type: p.type,
              name: p.name,
              value: p.value,
            })),
          };
        }),
      },
      null,
      2
    )
  );
  // eslint-disable-next-line no-console
  console.log("\n==============================================================\n");

  return transformed;
}

/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import type {
  ClusterParamResolver,
  XyColorComponent,
} from "../../../config/cluster.types";
import {
  type MatterClusterSide as MatterClusterSideType,
} from "../../../utils/constants";
import { MatterClusterSide } from "./types";

/** Matter cluster fields on {@link ESPRMMatterDeviceParam}. */
interface MatterDeviceParamFields {
  clusterId?: number;
  clusterType?: MatterClusterSideType;
  endpointId?: number;
  matterAttributeId?: number;
  writeAsCommand?: boolean;
  matterCommandId?: number;
  /** Snapshot from cluster registry at transform time; used by {@link ESPRMMatterDeviceParam.setValue}. */
  resolver?: ClusterParamResolver;
  /**
   * XY-compound color backing: the param has no attribute of its own — its
   * value derives from the endpoint's (CurrentX, CurrentY) pair and writes
   * invoke `MoveToColor`. `matterAttributeId`/`resolver` are unset.
   */
  xyColorComponent?: XyColorComponent;
}

/** Compiled or raw Matter cluster param produced during node transform. */
interface MatterMappedParamFields extends MatterDeviceParamFields {
  clusterSide: MatterClusterSideType;
  deviceName: string;
}

function parseHexId(value: string): number | undefined {
  const id = parseInt(value, 16);
  return Number.isNaN(id) ? undefined : id;
}

function formatHexId(id: number): string {
  return `0x${id.toString(16)}`;
}

function parseAttributeIds(attributes?: string[] | null): number[] {
  if (!attributes?.length) {
    return [];
  }

  return attributes
    .map((key) => parseHexId(key))
    .filter((id): id is number => id !== undefined);
}

function clusterType(clusterId: number, side: MatterClusterSide): string {
  return `${side}:${formatHexId(clusterId)}`;
}

export {
  parseAttributeIds,
  clusterType,
  formatHexId,
  parseHexId,
};

export type {
  MatterDeviceParamFields,
  MatterMappedParamFields,
};

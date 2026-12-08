/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  ESPRMDeviceParam,
  ESPRMDeviceParamInterface,
  ESPRMNode,
} from "@espressif/rainmaker-base-sdk";
import type { ClusterParamResolver } from "./config/cluster.types";
import type { MatterDeviceParamFields } from "./services/ESPRMMatterHelpers/TransformMatterNodeDetails/MatterParamCommon";

/**
 * Matter cluster parameter — extends {@link ESPRMDeviceParam} with endpoint/cluster metadata.
 * Use for params mapped from Matter clusters (e.g. `server:0x6`), not RainMaker `esp.param.*` types.
 */
export class ESPRMMatterDeviceParam
  extends ESPRMDeviceParam
  implements MatterDeviceParamFields
{
  clusterId?: number;
  clusterType?: MatterDeviceParamFields["clusterType"];
  endpointId?: number;
  matterAttributeId?: number;
  writeAsCommand?: boolean;
  matterCommandId?: number;
  labels?: Record<string, string>;
  rawModes?: Record<string, number>;
  resolver?: ClusterParamResolver;
  xyColorComponent?: MatterDeviceParamFields["xyColorComponent"];

  constructor(
    data: ESPRMDeviceParamInterface & Partial<MatterDeviceParamFields> & {
      labels?: Record<string, string>;
      rawModes?: Record<string, number>;
      resolver?: ClusterParamResolver;
    },
    nodeRef: ESPRMNode
  ) {
    super(data, nodeRef);

    this.clusterId = data.clusterId;
    this.clusterType = data.clusterType;
    this.endpointId = data.endpointId;
    this.matterAttributeId = data.matterAttributeId;
    this.writeAsCommand = data.writeAsCommand;
    this.matterCommandId = data.matterCommandId;
    this.labels = data.labels;
    this.rawModes = data.rawModes;
    this.resolver = data.resolver;
    this.xyColorComponent = data.xyColorComponent;
  }
}

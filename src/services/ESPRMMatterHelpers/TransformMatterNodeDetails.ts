/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

export { mapNodeDetails, toRainmakerNode } from "./TransformMatterNodeDetails/TransformNode";
export { transformGroupNodes } from "./TransformMatterNodeDetails/TransformGroupNodes";

export { buildNodeConfig, mapMatterNodeData } from "./TransformMatterNodeDetails/ProcessMatter";
export { mapRainMakerNodeData } from "./TransformMatterNodeDetails/ProcessRainmaker";

export type { TransformedMatterNodeData } from "./TransformMatterNodeDetails/types";

export {
  MatterMappedDevice,
  buildESPRMMatterNodeDevices,
  buildESPRMMatterNodeDevice,
  transformMatterNodeDevices,
} from "./TransformMatterNodeDetails/TransformDevice";
export {
  MatterMappedService,
  buildESPRMMatterNodeService,
  buildESPRMMatterNodeServices,
} from "./TransformMatterNodeDetails/TransformService";
export { clustersToDeviceParams } from "./TransformMatterNodeDetails/TransformDeviceParam";
export { clustersToServiceParams } from "./TransformMatterNodeDetails/TransformServiceParam";
export { buildClusterParams } from "./TransformMatterNodeDetails/buildClusterParams";
export {
  registerClusterConfig,
  setClusterConfig,
  getClusterConfig,
  clearClusterConfig,
  getClusterRegistryEntry,
  encodeClusterParamValue,
} from "../../config/clusterRegistry";
export type {
  ClusterParamOption,
  ClusterParamResolver,
  ClusterParamDefinition,
  ClusterRegistryEntry,
  ClusterConfigMap,
} from "../../config/cluster.types";
export { MATTER_PARAM_VALUE_UNKNOWN } from "../../config/cluster.types";

export { isMatterNode, buildMatterEndpoints } from "../../utils/matterNodeUtils";

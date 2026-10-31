/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMDeviceParamInterface } from "@espressif/rainmaker-base-sdk";
import {
  MatterClusterSide,
  MatterParamDataType,
  MatterParamProperty,
  MatterTransformErrorCodes,
} from "../../../utils/constants";
import { failSafeBuildAll } from "../../../utils/failSafeBuild";
import { buildClusterParams } from "./buildClusterParams";
import {
  clusterType,
  MatterMappedParamFields,
  parseAttributeIds,
  parseHexId,
} from "./MatterParamCommon";

interface MatterMappedParam
  extends ESPRMDeviceParamInterface,
    MatterMappedParamFields {}

function clustersToDeviceParams(
  clusters: Record<string, { attributes?: string[] | null }> | undefined,
  clusterSide: MatterClusterSide,
  endpointId: number,
  deviceName: string
): MatterMappedParam[] {
  if (!clusters) {
    return [];
  }

  return failSafeBuildAll(
    MatterTransformErrorCodes.DEVICE_PARAM_TRANSFORM_FAILURE,
    Object.entries(clusters),
    ([clusterKey, clusterData]) => {
      const clusterId = parseHexId(clusterKey);
      if (clusterId === undefined) {
        return undefined;
      }

      const attributeIds = parseAttributeIds(clusterData?.attributes);
      const compiledParams = buildClusterParams(
        clusterId,
        clusterSide,
        endpointId,
        deviceName,
        attributeIds
      );

      if (compiledParams.length > 0) {
        return compiledParams;
      }

      const param: MatterMappedParam = {
        clusterSide,
        deviceName,
        name: "",
        type: clusterType(clusterId, clusterSide),
        dataType:
          attributeIds.length <= 1
            ? MatterParamDataType.JSON
            : MatterParamDataType.OBJECT,
        properties:
          clusterSide === MatterClusterSide.SERVER
            ? [MatterParamProperty.READ, MatterParamProperty.WRITE]
            : [MatterParamProperty.READ],
        value: undefined,
        clusterId,
        clusterType: clusterSide,
        endpointId,
        matterAttributeId: attributeIds[0],
      };

      return param;
    },
    ([clusterKey]) => ({
      clusterKey,
      endpointId,
      deviceName,
      clusterSide,
    })
  ).flat();
}

export { MatterMappedParam, clustersToDeviceParams };

/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMServiceParamInterface } from "@espressif/rainmaker-base-sdk";
import {
  MatterClusterSide,
  MatterParamDataType,
  MatterParamProperty,
  MatterTransformErrorCodes,
} from "../../../utils/constants";
import { failSafeBuildAll } from "../../../utils/failSafeBuild";
import {
  clusterType,
  MatterDeviceParamFields,
  parseAttributeIds,
  parseHexId,
} from "./MatterParamCommon";

interface MatterMappedServiceParam
  extends ESPRMServiceParamInterface,
    MatterDeviceParamFields {
  clusterSide: MatterClusterSide;
}

/**
 * Maps Matter clusters to service parameters. Serives are functionalities that are not shown in the UI. For example timezone, localcontrol, ota
 * @param clusters - The clusters to map.
 * @param clusterSide - The cluster side to map.
 * @param endpointId - The endpoint ID to map.
 * @param serviceName - The service name to map.
 *
 * @note - need to define in the cluster.config.ts file about which clusters to be built as service params.
 *
 * @returns The mapped service parameters.
 * @example
 * const clusters = {
 *   "0x6": { attributes: ["0x0"] },
 *   "0x7": { attributes: ["0x0"] },
 * };
 * const clusterSide = MatterClusterSide.SERVER;
 * const endpointId = 0;
 * const serviceName = "serviceName";
 */
function clustersToServiceParams(
  clusters: Record<string, { attributes?: string[] | null }> | undefined,
  clusterSide: MatterClusterSide,
  endpointId: number,
  serviceName: string
): MatterMappedServiceParam[] {
  if (!clusters) {
    return [];
  }

  return failSafeBuildAll(
    MatterTransformErrorCodes.SERVICE_PARAM_TRANSFORM_FAILURE,
    Object.entries(clusters),
    ([clusterKey, clusterData]) => {
      const clusterId = parseHexId(clusterKey);
      if (clusterId === undefined) {
        return undefined;
      }

      const attributeIds = parseAttributeIds(clusterData?.attributes);
      const type = clusterType(clusterId, clusterSide);

      return {
        clusterSide,
        serviceName,
        name: "",
        type,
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
      };
    },
    ([clusterKey]) => ({
      clusterKey,
      endpointId,
      serviceName,
      clusterSide,
    })
  );
}

export { MatterMappedServiceParam, clustersToServiceParams };

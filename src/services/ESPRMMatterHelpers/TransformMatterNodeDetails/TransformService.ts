/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMMatterMetadataInterface } from "../../../types/io/output";
import {
  MatterClusterSide,
  MatterMetadataServiceName,
  MatterMetadataServiceType,
  MatterTransformErrorCodes,
} from "../../../utils/constants";
import { failSafeBuild } from "../../../utils/failSafeBuild";
import {
  MatterMappedServiceParam,
  clustersToServiceParams,
} from "./TransformServiceParam";

interface MatterMappedService {
  name: string;
  type: string;
  params?: MatterMappedServiceParam[];
}

function getRootEndpoint(
  matterMeta: ESPRMMatterMetadataInterface
): { clusters?: { servers?: Record<string, { attributes?: string[] | null }>; clients?: Record<string, { attributes?: string[] | null }> } } | undefined {
  return matterMeta.endpoints?.["0x0"] ?? matterMeta.endpoints?.["0"];
}

function buildESPRMMatterNodeService(
  matterMeta: ESPRMMatterMetadataInterface
): MatterMappedService | undefined {
  const rootEndpoint = getRootEndpoint(matterMeta);
  if (!rootEndpoint) {
    return undefined;
  }

  const serviceParams = [
    ...clustersToServiceParams(
      rootEndpoint.clusters?.servers,
      MatterClusterSide.SERVER,
      0,
      MatterMetadataServiceName
    ),
    ...clustersToServiceParams(
      rootEndpoint.clusters?.clients,
      MatterClusterSide.CLIENT,
      0,
      MatterMetadataServiceName
    ),
  ];

  if (serviceParams.length === 0) {
    return undefined;
  }

  return {
    name: MatterMetadataServiceName,
    type: MatterMetadataServiceType,
    params: serviceParams,
  };
}

function buildESPRMMatterNodeServices(
  matterMeta: ESPRMMatterMetadataInterface
): MatterMappedService[] {
  const service = failSafeBuild(
    MatterTransformErrorCodes.SERVICE_TRANSFORM_FAILURE,
    { deviceName: matterMeta.deviceName },
    () => buildESPRMMatterNodeService(matterMeta)
  );
  return service ? [service] : [];
}

export {
  MatterMappedService,
  buildESPRMMatterNodeService,
  buildESPRMMatterNodeServices,
};

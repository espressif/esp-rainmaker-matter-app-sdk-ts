/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMDeviceParamInterface } from "@espressif/rainmaker-base-sdk";
import type { MatterMappedParamFields } from "./MatterParamCommon";
import {
  MATTER_PARAM_VALUE_UNKNOWN,
  type ClusterParamOption,
} from "../../../config/cluster.types";
import { getClusterRegistryEntry } from "../../../config/clusterRegistry";
import type { ClusterParamDefinition } from "../../../config/cluster.types";
import {
  MatterClusterSide,
  MatterParamProperty,
} from "../../../utils/constants";
import { clusterType } from "./MatterParamCommon";

function resolveParamProperties(
  paramDef: ClusterParamDefinition,
  clusterSide: MatterClusterSide,
): string[] {
  if (paramDef.properties?.length) {
    return [...paramDef.properties];
  }

  return clusterSide === MatterClusterSide.SERVER
    ? [MatterParamProperty.READ, MatterParamProperty.WRITE]
    : [MatterParamProperty.READ];
}

function shouldDefaultToFirstOption(
  paramDef: ClusterParamDefinition,
  value: string,
): boolean {
  if (value !== MATTER_PARAM_VALUE_UNKNOWN && value !== "") {
    return false;
  }

  if (paramDef.type === "command" || paramDef.type === "int") {
    return false;
  }

  return (
    paramDef.type === "enum" &&
    paramDef.optionsAttribute !== paramDef.valueAttribute
  );
}

function resolveMatterAttributeId(
  paramDef: ClusterParamDefinition,
): number | undefined {
  if (paramDef.writeAsCommand || paramDef.matterCommandId !== undefined) {
    return undefined;
  }

  return paramDef.valueAttribute;
}

/** Compiled cluster param enum config (SDK param `bounds` + top-level fields). */
export interface ClusterParamConfig {
  validStrings: string[];
  labels: Record<string, string>;
  rawModes: Record<string, number>;
}

/**
 * Builds top-level enum config for compiled cluster params.
 * @param options - Compiled cluster options.
 * @returns Param config written to SDK param `bounds` and top-level enum fields.
 */
function buildClusterParamConfig(
  options: ClusterParamOption[],
): ClusterParamConfig {
  return {
    validStrings: options.map((option) => option.value),
    labels: Object.fromEntries(
      options.map((option) => [option.value, option.label]),
    ),
    rawModes: Object.fromEntries(
      options.map((option) => [option.value, option.rawMode]),
    ),
  };
}

/** SDK param with compiled cluster enum config at top level. */
export type CompiledClusterParam = ESPRMDeviceParamInterface &
  MatterMappedParamFields &
  Partial<ClusterParamConfig>;

/**
 * Compiles registered Matter clusters into semantic UI params from cluster registry only.
 * Live attribute values are not read from cloud `params`; use {@link ESPRMMatterDeviceParam.getValue}
 * or Matter subscription after transform.
 * Unregistered clusters return an empty array so callers can fall back to raw mapping.
 * @param clusterId - Matter cluster id.
 * @param clusterSide - Server or client cluster side.
 * @param endpointId - Matter endpoint id.
 * @param deviceName - RainMaker device name (endpoint hex id).
 * @returns Compiled params when the cluster is registered; otherwise `[]`.
 */
export function buildClusterParams(
  clusterId: number,
  clusterSide: MatterClusterSide,
  endpointId: number,
  deviceName: string,
): CompiledClusterParam[] {
  const registry = getClusterRegistryEntry(clusterId);
  if (!registry) {
    return [];
  }

  return registry.params.map((paramDef) => {
    let options = paramDef.resolver.decodeOptions(undefined);
    if (options.length === 0) {
      options = registry.defaultOptions ?? [];
    }
    const paramConfig = buildClusterParamConfig(options);
    let value = paramDef.resolver.decodeValue(undefined, paramConfig.rawModes);
    if (shouldDefaultToFirstOption(paramDef, value) && options.length > 0) {
      value = options[0].value;
    }

    return {
      clusterSide,
      deviceName,
      name: paramDef.name,
      type: clusterType(clusterId, clusterSide),
      uiType: paramDef.uiType,
      dataType: paramDef.dataType,
      properties: resolveParamProperties(paramDef, clusterSide),
      value,
      validStrings: paramConfig.validStrings.length
        ? paramConfig.validStrings
        : undefined,
      labels: paramConfig.labels,
      rawModes: paramConfig.rawModes,
      bounds: {
        ...paramConfig,
        ...(paramDef.meta ?? {}),
      },
      clusterId,
      endpointId,
      clusterType: clusterSide,
      matterAttributeId: resolveMatterAttributeId(paramDef),
      writeAsCommand: paramDef.writeAsCommand,
      matterCommandId: paramDef.matterCommandId,
      resolver: paramDef.resolver,
    };
  });
}

export type { ClusterParamOption };

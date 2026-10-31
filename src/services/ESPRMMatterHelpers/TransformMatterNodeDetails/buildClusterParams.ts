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
  MATTER_ATTRIBUTE_GATED_CLUSTER_IDS,
  MatterClusterSide,
  MatterParamProperty,
  MatterXyColorControl,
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
 *
 * For attribute-gated clusters ({@link MATTER_ATTRIBUTE_GATED_CLUSTER_IDS}),
 * params whose `valueAttribute` the device does not advertise are dropped
 * (with no attribute list we fail open). On an XY-only color
 * endpoint (CurrentX/CurrentY advertised, neither HS attribute), params with
 * `xyColorComponent` compile XY-backed instead of being dropped: no
 * `matterAttributeId`/`resolver`, value from the pair, writes via `MoveToColor`.
 * @param clusterId - Matter cluster id.
 * @param clusterSide - Server or client cluster side.
 * @param endpointId - Matter endpoint id.
 * @param deviceName - RainMaker device name (endpoint hex id).
 * @param advertisedAttributes - Attribute ids the device advertises for this
 * cluster, when the metadata carried them.
 * @returns Compiled params when the cluster is registered; otherwise `[]`.
 */
export function buildClusterParams(
  clusterId: number,
  clusterSide: MatterClusterSide,
  endpointId: number,
  deviceName: string,
  advertisedAttributes?: number[],
): CompiledClusterParam[] {
  const registry = getClusterRegistryEntry(clusterId);
  if (!registry) {
    return [];
  }

  const gatedAttributes =
    MATTER_ATTRIBUTE_GATED_CLUSTER_IDS.includes(clusterId) &&
    advertisedAttributes &&
    advertisedAttributes.length > 0
      ? advertisedAttributes
      : undefined;
  // XY-only color light: the (CurrentX, CurrentY) pair is advertised but
  // neither HS attribute is, so `xyColorComponent` params compile XY-backed
  // instead of being dropped. Mixed HS+XY firmwares keep the HS backing.
  const xyColorFallback =
    gatedAttributes !== undefined &&
    gatedAttributes.includes(MatterXyColorControl.CURRENT_X_ATTRIBUTE) &&
    gatedAttributes.includes(MatterXyColorControl.CURRENT_Y_ATTRIBUTE) &&
    !gatedAttributes.includes(MatterXyColorControl.CURRENT_HUE_ATTRIBUTE) &&
    !gatedAttributes.includes(
      MatterXyColorControl.CURRENT_SATURATION_ATTRIBUTE,
    );
  const paramDefs = gatedAttributes
    ? registry.params.filter(
        (def) =>
          gatedAttributes.includes(def.valueAttribute) ||
          (xyColorFallback && def.xyColorComponent !== undefined),
      )
    : registry.params;

  return paramDefs.map((paramDef) => {
    let options = paramDef.resolver.decodeOptions(undefined);
    if (options.length === 0) {
      options = registry.defaultOptions ?? [];
    }
    const paramConfig = buildClusterParamConfig(options);
    let value = paramDef.resolver.decodeValue(undefined, paramConfig.rawModes);
    if (shouldDefaultToFirstOption(paramDef, value) && options.length > 0) {
      value = options[0].value;
    }
    const xyBacked = xyColorFallback && paramDef.xyColorComponent !== undefined;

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
      matterAttributeId: xyBacked
        ? undefined
        : resolveMatterAttributeId(paramDef),
      writeAsCommand: xyBacked ? undefined : paramDef.writeAsCommand,
      matterCommandId: xyBacked ? undefined : paramDef.matterCommandId,
      resolver: xyBacked ? undefined : paramDef.resolver,
      xyColorComponent: xyBacked ? paramDef.xyColorComponent : undefined,
    };
  });
}

export type { ClusterParamOption };

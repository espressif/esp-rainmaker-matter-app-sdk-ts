/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  MATTER_PARAM_VALUE_UNKNOWN,
  type ClusterParamOption,
  type ClusterConfigMap,
} from "../../src/config/cluster.types";
import {
  MatterParamDataType,
  MatterParamUiType,
} from "../../src/utils/constants";

const RVC_RUN_MODE_TAG_LABELS: Record<number, string> = {
  0x4000: "idle",
  0x4001: "cleaning",
  0x4002: "mapping",
};

const RVC_RUN_MODE_DEFAULT_OPTIONS: ClusterParamOption[] = [
  { value: "idle", label: "Idle", rawMode: 0 },
  { value: "cleaning", label: "Cleaning", rawMode: 1 },
  { value: "mapping", label: "Mapping", rawMode: 2 },
];

function normalizeSupportedModesPayload(supportedModes: unknown): unknown[] {
  if (supportedModes == null) {
    return [];
  }

  if (typeof supportedModes === "string") {
    try {
      return normalizeSupportedModesPayload(JSON.parse(supportedModes));
    } catch {
      return [];
    }
  }

  if (Array.isArray(supportedModes)) {
    return supportedModes;
  }

  if (typeof supportedModes === "object") {
    const record = supportedModes as Record<string, unknown>;
    const nested =
      record[0] ??
      record["0"] ??
      record["0x0"];
    if (nested !== undefined && nested !== supportedModes) {
      return normalizeSupportedModesPayload(nested);
    }
  }

  return [];
}

function decodeRvcRunModeOptions(supportedModes: unknown): ClusterParamOption[] {
  const entries = normalizeSupportedModesPayload(supportedModes);
  if (entries.length === 0) {
    return [];
  }

  return entries.flatMap((entry) => {
    if (!entry || typeof entry !== "object") {
      return [];
    }

    const record = entry as Record<string, unknown>;
    const rawMode = Number(record.mode ?? record.Mode);
    if (!Number.isFinite(rawMode)) {
      return [];
    }

    const modeTags = Array.isArray(record.modeTags)
      ? record.modeTags
      : Array.isArray(record.ModeTags)
        ? record.ModeTags
        : [];
    const firstTag = modeTags[0];
    const tagNum =
      typeof firstTag === "number"
        ? firstTag
        : parseInt(String(firstTag), 16);
    const label = RVC_RUN_MODE_TAG_LABELS[tagNum] ?? `mode_${rawMode}`;

    return [{ value: label, label, rawMode }];
  });
}

function decodeRvcRunModeValue(
  rawValue: unknown,
  rawModes?: Record<string, number>,
): string {
  const firstUiValue = rawModes ? Object.keys(rawModes)[0] : undefined;
  const modeNum = Number(rawValue);
  if (!Number.isFinite(modeNum)) {
    return firstUiValue ?? MATTER_PARAM_VALUE_UNKNOWN;
  }

  if (!rawModes) {
    return firstUiValue ?? MATTER_PARAM_VALUE_UNKNOWN;
  }

  return (
    Object.entries(rawModes).find(([, rawMode]) => rawMode === modeNum)?.[0] ??
    firstUiValue ??
    MATTER_PARAM_VALUE_UNKNOWN
  );
}

function encodeRvcRunModeValue(
  uiValue: string,
  rawModes?: Record<string, number>,
): number | null {
  if (!rawModes) {
    return null;
  }

  return rawModes[uiValue] ?? null;
}

/** Test fixture cluster registry for RVC Run Mode (0x54). */
export const rvcClusterConfig: ClusterConfigMap = {
  "0x54": {
    clusterId: 0x54,
    name: "RVC Run Mode",
    defaultOptions: RVC_RUN_MODE_DEFAULT_OPTIONS,
    params: [
      {
        name: "runMode",
        type: "enum",
        valueAttribute: 1,
        optionsAttribute: 0,
        uiType: MatterParamUiType.DROPDOWN,
        dataType: MatterParamDataType.STRING,
        resolver: {
          decodeOptions: decodeRvcRunModeOptions,
          decodeValue: decodeRvcRunModeValue,
          encodeValue: encodeRvcRunModeValue,
        },
      },
    ],
  },
};

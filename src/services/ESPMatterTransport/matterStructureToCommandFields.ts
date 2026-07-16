/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { matterControlErrorMessages } from "../../utils/error/errorMessages";
import type { MatterDataValueStructure } from "../../types/io/input";
import { normalizeMatterWireType } from "./commandFieldsCodec";

interface MatterDataValueStructureElement {
  contextTag: number;
  data: {
    type: string;
    value: number;
    length?: number;
    octetLength?: number;
  };
}

function throwInvalidMatterStructure(): never {
  throw new Error(matterControlErrorMessages.INVALID_MATTER_STRUCTURE);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isMatterDataValueStructure(
  value: unknown
): value is MatterDataValueStructure {
  if (!isPlainObject(value) || value.type !== "Structure") {
    return false;
  }

  if (!Array.isArray(value.value)) {
    return false;
  }

  return value.value.every((element) => {
    if (!isPlainObject(element)) {
      return false;
    }

    const contextTag = element.contextTag;
    if (typeof contextTag !== "number" || !Number.isFinite(contextTag)) {
      return false;
    }

    const data = element.data;
    if (!isPlainObject(data)) {
      return false;
    }

    const byteLength = data.length ?? data.octetLength;
    const hasValidByteLength =
      byteLength === undefined ||
      (typeof byteLength === "number" &&
        Number.isFinite(byteLength) &&
        byteLength > 0);

    return (
      typeof data.type === "string" &&
      data.type.length > 0 &&
      typeof data.value === "number" &&
      Number.isFinite(data.value) &&
      hasValidByteLength
    );
  });
}

function isWireReadyCommandFields(
  value: unknown
): value is Record<string, number> {
  if (!isPlainObject(value) || isMatterDataValueStructure(value)) {
    return false;
  }

  return Object.entries(value).every(
    ([key, fieldValue]) =>
      key.length > 0 &&
      typeof fieldValue === "number" &&
      Number.isFinite(fieldValue)
  );
}

function readByteLength(data: MatterDataValueStructureElement["data"]): number | undefined {
  return data.length ?? data.octetLength;
}

function matterStructureToCommandFields(
  structure: MatterDataValueStructure
): Record<string, number> {
  if (!isMatterDataValueStructure(structure)) {
    throwInvalidMatterStructure();
  }

  const commandFields: Record<string, number> = {};

  for (const element of structure.value) {
    const { contextTag, data } = element;

    const byteLength = readByteLength(
      data as MatterDataValueStructureElement["data"]
    );
    const wireType = normalizeMatterWireType(data.type, data.value, byteLength);

    commandFields[`${contextTag}:${wireType}`] = data.value;
  }

  return commandFields;
}

export {
  isMatterDataValueStructure,
  isWireReadyCommandFields,
  matterStructureToCommandFields,
};

export type { MatterDataValueStructureElement };

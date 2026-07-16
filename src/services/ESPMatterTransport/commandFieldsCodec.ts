/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

/** Wire type codes used in matter_controller command field keys. */
const WIRE_TYPE_CODES = new Set([
  "U8",
  "U16",
  "U32",
  "U64",
  "S8",
  "S16",
  "S32",
  "S64",
  "Bool",
  "Enum8",
  "Enum16",
  "Bitmap8",
  "Bitmap16",
  "Bitmap32",
]);

const WIRE_TYPE_ALIASES: Record<string, string> = {
  UInt8: "U8",
  uint8: "U8",
  Unsigned8: "U8",
  UInt16: "U16",
  uint16: "U16",
  Unsigned16: "U16",
  UInt32: "U32",
  uint32: "U32",
  Unsigned32: "U32",
  UInt64: "U64",
  uint64: "U64",
  Unsigned64: "U64",
  Int8: "S8",
  int8: "S8",
  Signed8: "S8",
  Int16: "S16",
  int16: "S16",
  Signed16: "S16",
  Int32: "S32",
  int32: "S32",
  Signed32: "S32",
  Int64: "S64",
  int64: "S64",
  Signed64: "S64",
  Boolean: "Bool",
  boolean: "Bool",
  bool: "Bool",
};

function wireTypeFromByteLength(
  signed: boolean,
  byteLength: number
): string | undefined {
  switch (byteLength) {
    case 1:
      return signed ? "S8" : "U8";
    case 2:
      return signed ? "S16" : "U16";
    case 4:
      return signed ? "S32" : "U32";
    case 8:
      return signed ? "S64" : "U64";
    default:
      return undefined;
  }
}

function inferUnsignedWireType(value: number, byteLength?: number): string {
  const fromLength = wireTypeFromByteLength(false, byteLength ?? 0);
  if (fromLength) {
    return fromLength;
  }

  if (value >= 0 && value <= 0xff) {
    return "U8";
  }

  if (value >= 0 && value <= 0xffff) {
    return "U16";
  }

  if (value >= 0 && value <= 0xffffffff) {
    return "U32";
  }

  return "U64";
}

function inferSignedWireType(value: number, byteLength?: number): string {
  const fromLength = wireTypeFromByteLength(true, byteLength ?? 0);
  if (fromLength) {
    return fromLength;
  }

  if (value >= -0x80 && value <= 0x7f) {
    return "S8";
  }

  if (value >= -0x8000 && value <= 0x7fff) {
    return "S16";
  }

  if (value >= -0x80000000 && value <= 0x7fffffff) {
    return "S32";
  }

  return "S64";
}

/**
 * Maps a Matter TLV field type to the wire code used in command field keys
 * (`"<contextTag>:<typeCode>"`). Already-normalized codes pass through.
 */
function normalizeMatterWireType(
  type: string,
  value: number,
  byteLength?: number
): string {
  const alias = WIRE_TYPE_ALIASES[type];
  if (alias) {
    return alias;
  }

  if (WIRE_TYPE_CODES.has(type)) {
    return type;
  }

  switch (type) {
    case "UnsignedInteger":
    case "unsignedInt":
    case "unsigned":
      return inferUnsignedWireType(value, byteLength);
    case "SignedInteger":
    case "signedInt":
    case "signed":
      return inferSignedWireType(value, byteLength);
    default:
      return type;
  }
}

function isKnownMatterWireType(type: string): boolean {
  return WIRE_TYPE_CODES.has(type);
}

const WIRE_ATTRIBUTE_KEY = /^\d+:[A-Za-z0-9]+$/;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/**
 * True when `value` is already a CLI-parity typed attribute map
 * (e.g. `{ "0:U16": 1 }` / `{ "0:Bool": true }`).
 */
function isWireReadyAttributeValue(
  value: unknown
): value is Record<string, number | boolean | null> {
  if (!isPlainObject(value)) {
    return false;
  }

  const entries = Object.entries(value);
  if (entries.length === 0) {
    return false;
  }

  return entries.every(([key, fieldValue]) => {
    if (!WIRE_ATTRIBUTE_KEY.test(key)) {
      return false;
    }
    return (
      fieldValue === null ||
      typeof fieldValue === "boolean" ||
      (typeof fieldValue === "number" && Number.isFinite(fieldValue))
    );
  });
}

/**
 * Resolves a known wire type for an attribute write. Returns `undefined` when
 * the type cannot be determined (e.g. UI `dataType: "string"`).
 */
function resolveAttributeWireType(
  attributeType: string | undefined,
  value: unknown
): string | undefined {
  if (attributeType) {
    const numericHint = typeof value === "number" ? value : 0;
    const normalized = normalizeMatterWireType(attributeType, numericHint);
    if (isKnownMatterWireType(normalized)) {
      return normalized;
    }
  }

  if (typeof value === "boolean") {
    return "Bool";
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return value < 0
      ? inferSignedWireType(value)
      : inferUnsignedWireType(value);
  }

  return undefined;
}

/**
 * Wraps a scalar write value as CLI cmd-4353 typed map `{ "0:<Type>": value }`.
 * Passes through null/undefined, already-typed maps, and values with no known type.
 */
function toTypedAttributeValue(
  value: unknown,
  attributeType?: string
): unknown {
  if (value === null || value === undefined) {
    return value;
  }

  if (isWireReadyAttributeValue(value)) {
    return value;
  }

  const wireType = resolveAttributeWireType(attributeType, value);
  if (!wireType) {
    return value;
  }

  return { [`0:${wireType}`]: value };
}

export {
  inferSignedWireType,
  inferUnsignedWireType,
  isKnownMatterWireType,
  isWireReadyAttributeValue,
  normalizeMatterWireType,
  resolveAttributeWireType,
  toTypedAttributeValue,
};

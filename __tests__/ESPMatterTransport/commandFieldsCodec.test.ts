/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  inferSignedWireType,
  inferUnsignedWireType,
  isWireReadyAttributeValue,
  normalizeMatterWireType,
  toTypedAttributeValue,
} from "../../src/services/ESPMatterTransport/commandFieldsCodec";

describe("[Unit Test]: commandFieldsCodec", () => {
  test("passes through wire type codes", () => {
    expect(normalizeMatterWireType("U8", 1)).toBe("U8");
    expect(normalizeMatterWireType("U16", 0)).toBe("U16");
  });

  test("normalizes common aliases", () => {
    expect(normalizeMatterWireType("UInt8", 1)).toBe("U8");
    expect(normalizeMatterWireType("Boolean", 1)).toBe("Bool");
  });

  test("infers unsigned width from value when length is absent", () => {
    expect(inferUnsignedWireType(248)).toBe("U8");
    expect(inferUnsignedWireType(0x100)).toBe("U16");
    expect(inferUnsignedWireType(0x10000)).toBe("U32");
  });

  test("uses explicit byte length for UnsignedInteger", () => {
    expect(normalizeMatterWireType("UnsignedInteger", 0, 2)).toBe("U16");
    expect(normalizeMatterWireType("UnsignedInteger", 0, 1)).toBe("U8");
    expect(normalizeMatterWireType("UnsignedInteger", 0, 4)).toBe("U32");
  });

  test("infers signed width from value", () => {
    expect(inferSignedWireType(-1)).toBe("S8");
    expect(inferSignedWireType(-0x100)).toBe("S16");
  });

  describe("toTypedAttributeValue", () => {
    test("wraps bool as 0:Bool", () => {
      expect(toTypedAttributeValue(true)).toEqual({ "0:Bool": true });
      expect(toTypedAttributeValue(false, "bool")).toEqual({ "0:Bool": false });
    });

    test("wraps uint16 from attributeType (CLI write parity)", () => {
      expect(toTypedAttributeValue(1, "uint16")).toEqual({ "0:U16": 1 });
    });

    test("infers unsigned width when attributeType is absent", () => {
      expect(toTypedAttributeValue(1)).toEqual({ "0:U8": 1 });
      expect(toTypedAttributeValue(0x100)).toEqual({ "0:U16": 0x100 });
    });

    test("passes through null and already-typed maps", () => {
      expect(toTypedAttributeValue(null, "uint8")).toBeNull();
      expect(toTypedAttributeValue({ "0:U16": 1 })).toEqual({ "0:U16": 1 });
      expect(isWireReadyAttributeValue({ "0:Bool": true })).toBe(true);
    });

    test("leaves unknown UI string types unwrapped when value is not scalar", () => {
      expect(toTypedAttributeValue("on", "string")).toBe("on");
    });
  });
});

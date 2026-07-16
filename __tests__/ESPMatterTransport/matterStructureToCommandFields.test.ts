/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  isMatterDataValueStructure,
  isWireReadyCommandFields,
  matterStructureToCommandFields,
} from "../../src/services/ESPMatterTransport/matterStructureToCommandFields";
import { matterControlErrorMessages } from "../../src/utils/error/errorMessages";

describe("[Unit Test]: matterStructureToCommandFields", () => {
  const brightnessStructure = {
    type: "Structure" as const,
    value: [
      { contextTag: 0, data: { type: "U8", value: 64 } },
      { contextTag: 1, data: { type: "U16", value: 0 } },
      { contextTag: 2, data: { type: "U8", value: 0 } },
      { contextTag: 3, data: { type: "U8", value: 0 } },
    ],
  };

  test("flattens Structure TLV to wire-ready command fields", () => {
    expect(matterStructureToCommandFields(brightnessStructure)).toEqual({
      "0:U8": 64,
      "1:U16": 0,
      "2:U8": 0,
      "3:U8": 0,
    });
  });

  test("normalizes UnsignedInteger types using value and optional length", () => {
    expect(
      matterStructureToCommandFields({
        type: "Structure",
        value: [
          { contextTag: 0, data: { type: "UnsignedInteger", value: 248 } },
          { contextTag: 1, data: { type: "UnsignedInteger", value: 0, length: 2 } },
        ],
      })
    ).toEqual({
      "0:U8": 248,
      "1:U16": 0,
    });
  });

  test("isMatterDataValueStructure returns true for valid Structure", () => {
    expect(isMatterDataValueStructure(brightnessStructure)).toBe(true);
  });

  test("isMatterDataValueStructure returns false for non-Structure values", () => {
    expect(isMatterDataValueStructure(null)).toBe(false);
    expect(isMatterDataValueStructure({ type: "U8", value: 1 })).toBe(false);
    expect(isMatterDataValueStructure({ type: "Structure", value: "bad" })).toBe(
      false
    );
    expect(
      isMatterDataValueStructure({
        type: "Structure",
        value: [{ contextTag: "0", data: { type: "U8", value: 1 } }],
      })
    ).toBe(false);
  });

  test("isWireReadyCommandFields returns true for flat numeric field maps", () => {
    expect(
      isWireReadyCommandFields({
        "0:U8": 64,
        "1:U16": 0,
      })
    ).toBe(true);
  });

  test("isWireReadyCommandFields returns false for Structure payloads", () => {
    expect(isWireReadyCommandFields(brightnessStructure)).toBe(false);
  });

  test("isWireReadyCommandFields returns false for invalid field maps", () => {
    expect(isWireReadyCommandFields({ "0:U8": "64" })).toBe(false);
    expect(isWireReadyCommandFields({ "": 1 })).toBe(false);
    expect(isWireReadyCommandFields(null)).toBe(false);
  });

  test("throws INVALID_MATTER_STRUCTURE for malformed Structure elements", () => {
    expect(() =>
      matterStructureToCommandFields({
        type: "Structure",
        value: [{ contextTag: 0, data: { type: "U8", value: Number.NaN } }],
      } as never)
    ).toThrow(matterControlErrorMessages.INVALID_MATTER_STRUCTURE);

    expect(() =>
      matterStructureToCommandFields({
        type: "Structure",
        value: [{ data: { type: "U8", value: 1 } }],
      } as never)
    ).toThrow(matterControlErrorMessages.INVALID_MATTER_STRUCTURE);
  });
});

/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { buildESPRMMatterNodeDevices } from "../../src/services/ESPRMMatterHelpers/TransformMatterNodeDetails/TransformDevice";

const ON_OFF_CLUSTERS = {
  clusters: { servers: { "0x6": { attributes: ["0x0"] } } },
};

describe("[Unit Test]: Matter device `type` derivation", () => {
  test("prefers the endpoint DeviceTypeList (iOS id-array shape)", () => {
    const devices = buildESPRMMatterNodeDevices({
      deviceName: "Light",
      endpoints: {
        "0x1": { ...ON_OFF_CLUSTERS, deviceType: [269, 17] },
      },
    });
    // Decimal id — the shape `devices.config` control-panel routing matches.
    expect(devices[0]?.type).toBe("matter:269");
  });

  test("accepts a scalar endpoint deviceType (Android shape)", () => {
    const devices = buildESPRMMatterNodeDevices({
      deviceName: "Light",
      endpoints: { "0x1": { ...ON_OFF_CLUSTERS, deviceType: 257 } },
    });
    expect(devices[0]?.type).toBe("matter:257");
  });

  test("falls back to the legacy node-level deviceType", () => {
    const devices = buildESPRMMatterNodeDevices({
      deviceName: "Light",
      deviceType: 256,
      endpoints: { "0x1": ON_OFF_CLUSTERS },
    });
    expect(devices[0]?.type).toBe("matter:256");
  });

  test("never yields 'matter:undefined' when no deviceType exists", () => {
    const devices = buildESPRMMatterNodeDevices({
      deviceName: "Light",
      endpoints: { "0x1": ON_OFF_CLUSTERS },
    });
    expect(devices[0]?.type).toBe("matter:0x1");
  });

  test("parses hex-string device types", () => {
    const devices = buildESPRMMatterNodeDevices({
      deviceName: "Light",
      endpoints: { "0x1": { ...ON_OFF_CLUSTERS, deviceType: "0x10d" } },
    });
    expect(devices[0]?.type).toBe("matter:269");
  });
});

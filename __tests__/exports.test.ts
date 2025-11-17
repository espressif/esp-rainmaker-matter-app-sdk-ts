/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  ESPRMFabric,
  ESPRMMatterCommissioningRequest,
  ESPRMMatterBase,
  ESPRMMatterValidationError,
  ESPRMMatterCommissioningError,
  ESPRMMatterFabricError,
} from "../src";

describe("[Unit Test]: SDK Exports", () => {
  test("should export all required classes and interfaces", () => {
    // Test that all main classes are exported
    expect(ESPRMFabric).toBeDefined();
    expect(ESPRMMatterCommissioningRequest).toBeDefined();
    expect(ESPRMMatterBase).toBeDefined();

    // Test that error classes are exported
    expect(ESPRMMatterValidationError).toBeDefined();
    expect(ESPRMMatterCommissioningError).toBeDefined();
    expect(ESPRMMatterFabricError).toBeDefined();
  });

  test("should have correct error class inheritance", () => {
    const validationError = new ESPRMMatterValidationError("MISSING_CSR");
    const commissioningError = new ESPRMMatterCommissioningError(
      "COMMISSIONING_REQUEST_FAILED"
    );
    const fabricError = new ESPRMMatterFabricError("FABRIC_NOT_FOUND");

    expect(validationError).toBeInstanceOf(Error);
    expect(commissioningError).toBeInstanceOf(Error);
    expect(fabricError).toBeInstanceOf(Error);

    // Test that error messages are properly set
    expect(validationError.message).toContain("CSR");
    expect(commissioningError.message).toContain("commissioning");
    expect(fabricError.message).toContain("fabric");

    // Test that error codes are accessible
    expect(validationError.code).toBe("MISSING_CSR");
    expect(commissioningError.code).toBe("COMMISSIONING_REQUEST_FAILED");
    expect(fabricError.code).toBe("FABRIC_NOT_FOUND");
  });

  test("should have ESPRMMatterBase with static properties", () => {
    expect("matterVendorId" in ESPRMMatterBase).toBe(true);
    expect(typeof ESPRMMatterBase.configure).toBe("function");
    expect(typeof ESPRMMatterBase.setMatterAdapter).toBe("function");
  });

  test("should allow configuring matter vendor ID", () => {
    // Store original value (might be undefined)
    const originalVendorId = ESPRMMatterBase.matterVendorId;

    // Test that we can set the vendor ID
    ESPRMMatterBase.matterVendorId = "0x1234";
    expect(ESPRMMatterBase.matterVendorId).toBe("0x1234");

    // Test that we can change it again
    ESPRMMatterBase.matterVendorId = "0x5678";
    expect(ESPRMMatterBase.matterVendorId).toBe("0x5678");

    // Reset to original (if it existed)
    if (originalVendorId !== undefined) {
      ESPRMMatterBase.matterVendorId = originalVendorId;
    }
  });
});

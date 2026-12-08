/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */
// @ts-nocheck

import { ESPRMMatterBase } from "../src/ESPRMMatterBase";
import { ESPMatterCommissioningAdaptorInterface } from "../src/types/io/input";

describe("[Unit Test]: ESPRMMatterBase", () => {
  // Store original values to restore after tests
  let originalAdapter: ESPMatterCommissioningAdaptorInterface | undefined;
  let originalVendorId: string;

  beforeEach(() => {
    // Store original values
    originalAdapter = ESPRMMatterBase.ESPMatterCommissioningAdaptor;
    originalVendorId = ESPRMMatterBase.matterVendorId;
  });

  afterEach(() => {
    // Restore original values
    ESPRMMatterBase.ESPMatterCommissioningAdaptor = originalAdapter as any;
    ESPRMMatterBase.matterVendorId = originalVendorId;
  });

  describe("Static Properties", () => {
    test("should have ESPMatterCommissioningAdaptor property", () => {
      expect("ESPMatterCommissioningAdaptor" in ESPRMMatterBase).toBe(true);
    });

    test("should have matterVendorId property", () => {
      expect("matterVendorId" in ESPRMMatterBase).toBe(true);
    });

    test("should allow setting matterVendorId", () => {
      const testVendorId = "0x1234";
      ESPRMMatterBase.matterVendorId = testVendorId;
      expect(ESPRMMatterBase.matterVendorId).toBe(testVendorId);
    });

    test("should allow setting ESPMatterCommissioningAdaptor", () => {
      const mockAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn(),
        startEcosystemCommissioning: jest.fn(),
        postMessage: jest.fn(),
      };

      ESPRMMatterBase.ESPMatterCommissioningAdaptor = mockAdapter;
      expect(ESPRMMatterBase.ESPMatterCommissioningAdaptor).toBe(mockAdapter);
    });
  });

  describe("configure() Method", () => {
    let parentConfigureSpy: jest.SpyInstance;

    beforeEach(() => {
      // Mock the parent configure method to avoid storage initialization issues
      parentConfigureSpy = jest
        .spyOn(Object.getPrototypeOf(ESPRMMatterBase), "configure")
        .mockImplementation(() => {});
    });

    afterEach(() => {
      parentConfigureSpy.mockRestore();
    });

    test("should have configure method", () => {
      expect(typeof ESPRMMatterBase.configure).toBe("function");
    });

    test("should configure matterCommissioningAdaptor", () => {
      const mockAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn(),
        startEcosystemCommissioning: jest.fn(),
        postMessage: jest.fn(),
      };

      const config = {
        baseUrl: "https://api.rainmaker.espressif.com",
        storageAdapter: {
          getItem: jest.fn(),
          setItem: jest.fn(),
          removeItem: jest.fn(),
        },
        matterCommissioningAdaptor: mockAdapter,
        matterVendorId: "0x131B",
      };

      ESPRMMatterBase.configure(config);

      expect(ESPRMMatterBase.ESPMatterCommissioningAdaptor).toBe(mockAdapter);
    });

    test("should configure matterVendorId", () => {
      const testVendorId = "0x5678";
      const config = {
        baseUrl: "https://api.rainmaker.espressif.com",
        storageAdapter: {
          getItem: jest.fn(),
          setItem: jest.fn(),
          removeItem: jest.fn(),
        },
        matterVendorId: testVendorId,
      };

      ESPRMMatterBase.configure(config);

      expect(ESPRMMatterBase.matterVendorId).toBe(testVendorId);
    });

    test("should configure both adapter and vendorId", () => {
      const mockAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn(),
        startEcosystemCommissioning: jest.fn(),
        postMessage: jest.fn(),
      };
      const testVendorId = "0x9ABC";

      const config = {
        baseUrl: "https://api.rainmaker.espressif.com",
        storageAdapter: {
          getItem: jest.fn(),
          setItem: jest.fn(),
          removeItem: jest.fn(),
        },
        matterCommissioningAdaptor: mockAdapter,
        matterVendorId: testVendorId,
      };

      ESPRMMatterBase.configure(config);

      expect(ESPRMMatterBase.ESPMatterCommissioningAdaptor).toBe(mockAdapter);
      expect(ESPRMMatterBase.matterVendorId).toBe(testVendorId);
    });

    test("should not change adapter when not provided in config", () => {
      const initialAdapter = ESPRMMatterBase.ESPMatterCommissioningAdaptor;

      const config = {
        baseUrl: "https://api.rainmaker.espressif.com",
        storageAdapter: {
          getItem: jest.fn(),
          setItem: jest.fn(),
          removeItem: jest.fn(),
        },
        matterVendorId: "0xDEF0",
      };

      ESPRMMatterBase.configure(config);

      expect(ESPRMMatterBase.ESPMatterCommissioningAdaptor).toBe(initialAdapter);
      expect(ESPRMMatterBase.matterVendorId).toBe("0xDEF0");
    });

    test("should throw error when matterVendorId is missing", () => {
      const mockAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn(),
        startEcosystemCommissioning: jest.fn(),
        postMessage: jest.fn(),
      };

      const config = {
        baseUrl: "https://api.rainmaker.espressif.com",
        storageAdapter: {
          getItem: jest.fn(),
          setItem: jest.fn(),
          removeItem: jest.fn(),
        },
        matterCommissioningAdaptor: mockAdapter,
      };

      expect(() => {
        ESPRMMatterBase.configure(config as any);
      }).toThrow("Matter Vendor ID is required");
    });

    test("should throw error when matterVendorId is empty", () => {
      const config = {
        baseUrl: "https://api.rainmaker.espressif.com",
        storageAdapter: {
          getItem: jest.fn(),
          setItem: jest.fn(),
          removeItem: jest.fn(),
        },
        matterVendorId: "",
      };

      expect(() => {
        ESPRMMatterBase.configure(config);
      }).toThrow("Matter Vendor ID is required");
    });

    test("should call parent configure method", () => {
      const config = {
        baseUrl: "https://test.api.com",
        storageAdapter: {
          getItem: jest.fn(),
          setItem: jest.fn(),
          removeItem: jest.fn(),
        },
        matterVendorId: "0x131B",
      };

      ESPRMMatterBase.configure(config);

      expect(parentConfigureSpy).toHaveBeenCalledWith(config);
    });
  });

  describe("ESPMatterCommissioningAdaptor property", () => {
    test("should have ESPMatterCommissioningAdaptor property", () => {
      expect("ESPMatterCommissioningAdaptor" in ESPRMMatterBase).toBe(true);
    });

    test("should set the adapter correctly", () => {
      const mockAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn(),
        startEcosystemCommissioning: jest.fn(),
        postMessage: jest.fn(),
      };

      ESPRMMatterBase.ESPMatterCommissioningAdaptor = mockAdapter;

      expect(ESPRMMatterBase.ESPMatterCommissioningAdaptor).toBe(mockAdapter);
    });

    test("should allow setting adapter to null", () => {
      ESPRMMatterBase.ESPMatterCommissioningAdaptor = null as any;
      expect(ESPRMMatterBase.ESPMatterCommissioningAdaptor).toBeNull();
    });

    test("should allow setting adapter to undefined", () => {
      ESPRMMatterBase.ESPMatterCommissioningAdaptor = undefined as any;
      expect(ESPRMMatterBase.ESPMatterCommissioningAdaptor).toBeUndefined();
    });

    test("should replace existing adapter", () => {
      const firstAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn(),
        startEcosystemCommissioning: jest.fn(),
        postMessage: jest.fn(),
      };

      const secondAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn(),
        startEcosystemCommissioning: jest.fn(),
        postMessage: jest.fn(),
      };

      ESPRMMatterBase.ESPMatterCommissioningAdaptor = firstAdapter;
      expect(ESPRMMatterBase.ESPMatterCommissioningAdaptor).toBe(firstAdapter);

      ESPRMMatterBase.ESPMatterCommissioningAdaptor = secondAdapter;
      expect(ESPRMMatterBase.ESPMatterCommissioningAdaptor).toBe(secondAdapter);
      expect(ESPRMMatterBase.ESPMatterCommissioningAdaptor).not.toBe(firstAdapter);
    });
  });

  describe("Class Inheritance", () => {
    test("should extend ESPRMBase", () => {
      // ESPRMMatterBase should have the same prototype chain as ESPRMBase
      expect(ESPRMMatterBase.prototype.constructor.name).toBe(
        "ESPRMMatterBase"
      );

      // Should have inherited methods from ESPRMBase
      expect(typeof ESPRMMatterBase.configure).toBe("function");
    });

    test("should be instantiable", () => {
      const instance = new ESPRMMatterBase();
      expect(instance).toBeInstanceOf(ESPRMMatterBase);
    });
  });

  describe("Vendor ID Validation", () => {
    test("should accept valid hex vendor IDs", () => {
      const validVendorIds = ["0x131B", "0x1234", "0xABCD", "0xFFFF"];

      validVendorIds.forEach((vendorId) => {
        ESPRMMatterBase.matterVendorId = vendorId;
        expect(ESPRMMatterBase.matterVendorId).toBe(vendorId);
      });
    });

    test("should accept any string as vendor ID", () => {
      // The SDK doesn't validate vendor ID format - it's up to the platform adapter
      const vendorIds = ["invalid", "123", "test-vendor"];

      vendorIds.forEach((vendorId) => {
        ESPRMMatterBase.matterVendorId = vendorId;
        expect(ESPRMMatterBase.matterVendorId).toBe(vendorId);
      });
    });
  });

  describe("Adapter Interface Compliance", () => {
    test("should accept adapter with all required methods", () => {
      const compliantAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn().mockResolvedValue({ csr: "test" }),
        startEcosystemCommissioning: jest.fn().mockResolvedValue(() => {}),
        postMessage: jest.fn().mockResolvedValue({}),
      };

      expect(() => {
        ESPRMMatterBase.ESPMatterCommissioningAdaptor = compliantAdapter;
      }).not.toThrow();

      expect(ESPRMMatterBase.ESPMatterCommissioningAdaptor).toBe(compliantAdapter);
    });

    test("should store adapter with correct method signatures", () => {
      const adapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn(),
        startEcosystemCommissioning: jest.fn(),
        postMessage: jest.fn(),
      };

      ESPRMMatterBase.ESPMatterCommissioningAdaptor = adapter;
      const storedAdapter = ESPRMMatterBase.ESPMatterCommissioningAdaptor;

      expect(typeof storedAdapter.generateCSR).toBe("function");
      expect(typeof storedAdapter.startEcosystemCommissioning).toBe("function");
      expect(typeof storedAdapter.postMessage).toBe("function");
    });
  });
});

/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */
// @ts-nocheck

import { ESPRMMatterBase } from "../src/ESPRMMatterBase";
import { ESPMatterAdapterInterface } from "../src/types/input";

describe("[Unit Test]: ESPRMMatterBase", () => {
  // Store original values to restore after tests
  let originalAdapter: ESPMatterAdapterInterface | undefined;
  let originalVendorId: string;

  beforeEach(() => {
    // Store original values
    originalAdapter = ESPRMMatterBase.ESPMatterAdapter;
    originalVendorId = ESPRMMatterBase.matterVendorId;
  });

  afterEach(() => {
    // Restore original values
    ESPRMMatterBase.ESPMatterAdapter = originalAdapter as any;
    ESPRMMatterBase.matterVendorId = originalVendorId;
  });

  describe("Static Properties", () => {
    test("should have ESPMatterAdapter property", () => {
      expect("ESPMatterAdapter" in ESPRMMatterBase).toBe(true);
    });

    test("should have matterVendorId property", () => {
      expect("matterVendorId" in ESPRMMatterBase).toBe(true);
    });

    test("should allow setting matterVendorId", () => {
      const testVendorId = "0x1234";
      ESPRMMatterBase.matterVendorId = testVendorId;
      expect(ESPRMMatterBase.matterVendorId).toBe(testVendorId);
    });

    test("should allow setting ESPMatterAdapter", () => {
      const mockAdapter: ESPMatterAdapterInterface = {
        generateCSR: jest.fn(),
        startEcosystemCommissioning: jest.fn(),
        postMessage: jest.fn(),
      };

      ESPRMMatterBase.ESPMatterAdapter = mockAdapter;
      expect(ESPRMMatterBase.ESPMatterAdapter).toBe(mockAdapter);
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

    test("should configure matterAdapter", () => {
      const mockAdapter: ESPMatterAdapterInterface = {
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
        matterAdapter: mockAdapter,
        matterVendorId: "0x131B",
      };

      ESPRMMatterBase.configure(config);

      expect(ESPRMMatterBase.ESPMatterAdapter).toBe(mockAdapter);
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
      const mockAdapter: ESPMatterAdapterInterface = {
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
        matterAdapter: mockAdapter,
        matterVendorId: testVendorId,
      };

      ESPRMMatterBase.configure(config);

      expect(ESPRMMatterBase.ESPMatterAdapter).toBe(mockAdapter);
      expect(ESPRMMatterBase.matterVendorId).toBe(testVendorId);
    });

    test("should not change adapter when not provided in config", () => {
      const initialAdapter = ESPRMMatterBase.ESPMatterAdapter;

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

      expect(ESPRMMatterBase.ESPMatterAdapter).toBe(initialAdapter);
      expect(ESPRMMatterBase.matterVendorId).toBe("0xDEF0");
    });

    test("should throw error when matterVendorId is missing", () => {
      const mockAdapter: ESPMatterAdapterInterface = {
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
        matterAdapter: mockAdapter,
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

  describe("ESPMatterAdapter property", () => {
    test("should have ESPMatterAdapter property", () => {
      expect("ESPMatterAdapter" in ESPRMMatterBase).toBe(true);
    });

    test("should set the adapter correctly", () => {
      const mockAdapter: ESPMatterAdapterInterface = {
        generateCSR: jest.fn(),
        startEcosystemCommissioning: jest.fn(),
        postMessage: jest.fn(),
      };

      ESPRMMatterBase.ESPMatterAdapter = mockAdapter;

      expect(ESPRMMatterBase.ESPMatterAdapter).toBe(mockAdapter);
    });

    test("should allow setting adapter to null", () => {
      ESPRMMatterBase.ESPMatterAdapter = null as any;
      expect(ESPRMMatterBase.ESPMatterAdapter).toBeNull();
    });

    test("should allow setting adapter to undefined", () => {
      ESPRMMatterBase.ESPMatterAdapter = undefined as any;
      expect(ESPRMMatterBase.ESPMatterAdapter).toBeUndefined();
    });

    test("should replace existing adapter", () => {
      const firstAdapter: ESPMatterAdapterInterface = {
        generateCSR: jest.fn(),
        startEcosystemCommissioning: jest.fn(),
        postMessage: jest.fn(),
      };

      const secondAdapter: ESPMatterAdapterInterface = {
        generateCSR: jest.fn(),
        startEcosystemCommissioning: jest.fn(),
        postMessage: jest.fn(),
      };

      ESPRMMatterBase.ESPMatterAdapter = firstAdapter;
      expect(ESPRMMatterBase.ESPMatterAdapter).toBe(firstAdapter);

      ESPRMMatterBase.ESPMatterAdapter = secondAdapter;
      expect(ESPRMMatterBase.ESPMatterAdapter).toBe(secondAdapter);
      expect(ESPRMMatterBase.ESPMatterAdapter).not.toBe(firstAdapter);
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
      // The SDK doesn't validate vendor ID format - it's up to the native adapter
      const vendorIds = ["invalid", "123", "test-vendor"];

      vendorIds.forEach((vendorId) => {
        ESPRMMatterBase.matterVendorId = vendorId;
        expect(ESPRMMatterBase.matterVendorId).toBe(vendorId);
      });
    });
  });

  describe("Adapter Interface Compliance", () => {
    test("should accept adapter with all required methods", () => {
      const compliantAdapter: ESPMatterAdapterInterface = {
        generateCSR: jest.fn().mockResolvedValue({ csr: "test" }),
        startEcosystemCommissioning: jest.fn().mockResolvedValue(() => {}),
        postMessage: jest.fn().mockResolvedValue({}),
      };

      expect(() => {
        ESPRMMatterBase.ESPMatterAdapter = compliantAdapter;
      }).not.toThrow();

      expect(ESPRMMatterBase.ESPMatterAdapter).toBe(compliantAdapter);
    });

    test("should store adapter with correct method signatures", () => {
      const adapter: ESPMatterAdapterInterface = {
        generateCSR: jest.fn(),
        startEcosystemCommissioning: jest.fn(),
        postMessage: jest.fn(),
      };

      ESPRMMatterBase.ESPMatterAdapter = adapter;
      const storedAdapter = ESPRMMatterBase.ESPMatterAdapter;

      expect(typeof storedAdapter.generateCSR).toBe("function");
      expect(typeof storedAdapter.startEcosystemCommissioning).toBe("function");
      expect(typeof storedAdapter.postMessage).toBe("function");
    });
  });
});

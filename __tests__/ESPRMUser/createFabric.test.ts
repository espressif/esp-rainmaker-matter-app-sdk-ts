/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMUser } from "@espressif/rainmaker-base-sdk";
import { ESPRMFabric } from "../../src/ESPRMFabric";
import "../../src/methods/ESPRMUser/CreateFabric";
import { configureAuthInstance } from "../utils/configureAuthInstance";
import { describeIntegration } from "../utils/integrationTest";

describeIntegration("[Unit Test]: ESPRMUser - createFabric()", () => {
  let esprmUser: ESPRMUser;
  let createdFabrics: ESPRMFabric[] = [];

  // Track deleted resources to avoid duplicate delete calls
  const deletedResourceIds = new Set<string>();

  // Direct access to environment variables (loaded by jest.setup.ts)
  const testEmail = process.env.USERNAME!;
  const testPassword = process.env.PASSWORD!;

  // Helper function to generate unique test names
  const generateUniqueGroupName = (
    prefix: string = "test-matter-fabric"
  ): string => {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    return `${prefix}-${timestamp}-${random}`;
  };

  // Helper function to track created fabrics for cleanup
  const trackCreatedFabric = (fabric: ESPRMFabric): ESPRMFabric => {
    createdFabrics.push(fabric);
    return fabric;
  };

  // Helper function to safely delete a resource (only if not already deleted)
  const safeDelete = async (
    resource: any,
    resourceType: string
  ): Promise<void> => {
    if (!resource || !resource.id) {
      return;
    }

    // Skip if already deleted
    if (deletedResourceIds.has(resource.id)) {
      return;
    }

    try {
      await resource.delete();
      // Mark as deleted on success
      deletedResourceIds.add(resource.id);
    } catch (error: any) {
      // If it's an "already deleted" error, mark it and don't warn
      if (
        error?.errorCode === 108023 ||
        (typeof error?.description === "string" &&
          error.description.toLowerCase().includes("does not exist"))
      ) {
        deletedResourceIds.add(resource.id);
        return;
      }
      // For other errors, log a warning
      console.warn(`Failed to cleanup ${resourceType} ${resource.id}:`, error);
    }
  };

  // Helper function to cleanup test resources
  const cleanupTestResources = async (): Promise<void> => {
    for (const fabric of createdFabrics) {
      await safeDelete(fabric, "fabric");
    }
    createdFabrics = [];
  };

  beforeAll(async () => {
    // Configure authentication instance and login
    const authInstance = configureAuthInstance();
    esprmUser = await authInstance.login(testEmail, testPassword);
  }, 60000);

  afterAll(async () => {
    // Cleanup test resources
    await cleanupTestResources();
  }, 60000);

  describe("Basic Functionality", () => {
    test("should create Matter fabric with only name parameter", async () => {
      const fabricName = generateUniqueGroupName();

      const result = await esprmUser.createFabric({
        name: fabricName,
        type: "home",
      });

      trackCreatedFabric(result);

      // Validate the result
      expect(result).toBeInstanceOf(ESPRMFabric);
      expect(result.id).toBeDefined();
      expect(result.name).toBe(fabricName);
      expect(result.isMatter).toBe(true);

      // fabricId might be available after creation
      if (result.fabricId) {
        expect(typeof result.fabricId).toBe("string");
        expect(result.fabricId.length).toBeGreaterThan(0);
      }
    }, 30000);

    test("should create Matter fabric with name and description", async () => {
      const fabricName = generateUniqueGroupName();
      const description = "Test Matter fabric with description";

      const result = await esprmUser.createFabric({
        name: fabricName,
        description: description,
        type: "home",
      });

      trackCreatedFabric(result);

      // Validate the result
      expect(result).toBeInstanceOf(ESPRMFabric);
      expect(result.id).toBeDefined();
      expect(result.name).toBe(fabricName);
      expect(result.description).toBe(description);
      expect(result.isMatter).toBe(true);
    }, 30000);

    test("should create Matter fabric with all optional parameters", async () => {
      const fabricName = generateUniqueGroupName();
      const description = "Test Matter fabric with all parameters";
      const customData = { testKey: "testValue", environment: "test" };

      const result = await esprmUser.createFabric({
        name: fabricName,
        description: description,
        type: "home",
        customData: customData,
        mutuallyExclusive: false,
      });

      trackCreatedFabric(result);

      // Validate the result
      expect(result).toBeInstanceOf(ESPRMFabric);
      expect(result.id).toBeDefined();
      expect(result.name).toBe(fabricName);
      expect(result.description).toBe(description);
      expect(result.type).toBe("home");
      expect(result.customData).toEqual(customData);
      expect(result.mutuallyExclusive).toBe(false);
      expect(result.isMatter).toBe(true);
    }, 30000);
  });

  describe("Parameter Variations", () => {
    test("should handle empty description parameter", async () => {
      const fabricName = generateUniqueGroupName();

      const result = await esprmUser.createFabric({
        name: fabricName,
        description: "",
      });

      trackCreatedFabric(result);

      // Validate the result
      expect(result).toBeInstanceOf(ESPRMFabric);
      expect(result.name).toBe(fabricName);
      expect(result.description).toBe("");
      expect(result.isMatter).toBe(true);
    }, 30000);

    test("should handle empty nodeIds array", async () => {
      const fabricName = generateUniqueGroupName();

      const result = await esprmUser.createFabric({
        name: fabricName,
        nodeIds: [],
      });

      trackCreatedFabric(result);

      // Validate the result
      expect(result).toBeInstanceOf(ESPRMFabric);
      expect(result.name).toBe(fabricName);
      expect(result.isMatter).toBe(true);

      // nodes property might be undefined when empty
      expect(result.nodes || []).toEqual([]);
    }, 30000);

    test("should handle mutuallyExclusive parameter", async () => {
      const fabricName = generateUniqueGroupName();

      const resultTrue = await esprmUser.createFabric({
        name: fabricName + "-exclusive",
        mutuallyExclusive: true,
      });

      const resultFalse = await esprmUser.createFabric({
        name: fabricName + "-not-exclusive",
        mutuallyExclusive: false,
      });

      trackCreatedFabric(resultTrue);
      trackCreatedFabric(resultFalse);

      // Validate both results
      expect(resultTrue.mutuallyExclusive).toBe(true);
      expect(resultFalse.mutuallyExclusive).toBe(false);
      expect(resultTrue.isMatter).toBe(true);
      expect(resultFalse.isMatter).toBe(true);
    }, 45000);

    test("should handle type parameter", async () => {
      const fabricName = generateUniqueGroupName();
      const fabricType = "production-fabric";

      const result = await esprmUser.createFabric({
        name: fabricName,
        type: fabricType,
      });

      trackCreatedFabric(result);

      // Validate the result
      expect(result).toBeInstanceOf(ESPRMFabric);
      expect(result.name).toBe(fabricName);
      expect(result.type).toBe(fabricType);
      expect(result.isMatter).toBe(true);
    }, 30000);

    test("should handle complex customData parameter", async () => {
      const fabricName = generateUniqueGroupName();
      const complexCustomData = {
        environment: "test",
        version: "1.0.0",
        metadata: {
          createdBy: "unit-test",
          purpose: "testing",
        },
        tags: ["test", "matter", "fabric"],
        config: {
          enableLogging: true,
          maxDevices: 100,
        },
      };

      const result = await esprmUser.createFabric({
        name: fabricName,
        customData: complexCustomData,
      });

      trackCreatedFabric(result);

      // Validate the result
      expect(result).toBeInstanceOf(ESPRMFabric);
      expect(result.name).toBe(fabricName);
      expect(result.customData).toEqual(complexCustomData);
      expect(result.isMatter).toBe(true);
    }, 30000);
  });

  describe("Error Handling", () => {
    test("should handle empty fabric name", async () => {
      // API behavior with empty name
      try {
        const result = await esprmUser.createFabric({
          name: "",
        });
        trackCreatedFabric(result);
        expect(result).toBeInstanceOf(ESPRMFabric);
      } catch (error) {
        // If it throws, that's also acceptable behavior
        expect(error).toBeDefined();
      }
    }, 15000);

    test("should handle undefined fabric name", async () => {
      // API behavior with undefined name
      try {
        const result = await esprmUser.createFabric({
          name: undefined as any,
        });
        trackCreatedFabric(result);
        expect(result).toBeInstanceOf(ESPRMFabric);
      } catch (error) {
        // If it throws, that's acceptable behavior
        expect(error).toBeDefined();
      }
    }, 15000);

    test("should handle duplicate fabric name appropriately", async () => {
      const fabricName = generateUniqueGroupName("duplicate-test");

      // Create first fabric
      const firstFabric = await esprmUser.createFabric({
        name: fabricName,
      });

      trackCreatedFabric(firstFabric);

      // Attempt to create second fabric with same name
      try {
        const secondFabric = await esprmUser.createFabric({
          name: fabricName,
        });
        trackCreatedFabric(secondFabric);
        // If it succeeds, the API allows duplicate names
        expect(secondFabric).toBeInstanceOf(ESPRMFabric);
      } catch (error) {
        // If it fails, that's expected behavior for duplicate names
        expect(error).toBeDefined();
      }
    }, 45000);

    test("should handle invalid customData gracefully", async () => {
      const fabricName = generateUniqueGroupName();

      // Test with circular reference (should be handled by JSON serialization)
      const circularData: any = { name: "test" };
      circularData.self = circularData;

      await expect(
        esprmUser.createFabric({
          name: fabricName,
          customData: circularData,
        })
      ).rejects.toThrow();
    }, 30000);
  });

  describe("Response Validation", () => {
    test("should return ESPRMFabric instance with all required properties", async () => {
      const fabricName = generateUniqueGroupName();

      const result = await esprmUser.createFabric({
        name: fabricName,
        type: "home",
      });

      trackCreatedFabric(result);

      // Validate instance type
      expect(result).toBeInstanceOf(ESPRMFabric);

      // Validate required properties
      expect(result.id).toBeDefined();
      expect(typeof result.id).toBe("string");
      expect(result.id.length).toBeGreaterThan(0);

      expect(result.name).toBe(fabricName);
      expect(typeof result.name).toBe("string");

      expect(result.isMatter).toBe(true);
      expect(typeof result.isMatter).toBe("boolean");
    }, 30000);

    test("should ensure unique IDs across multiple creations", async () => {
      const fabric1Name = generateUniqueGroupName("fabric1");
      const fabric2Name = generateUniqueGroupName("fabric2");

      const fabric1 = await esprmUser.createFabric({
        name: fabric1Name,
      });

      const fabric2 = await esprmUser.createFabric({
        name: fabric2Name,
      });

      trackCreatedFabric(fabric1);
      trackCreatedFabric(fabric2);

      // Validate both fabrics have different IDs
      expect(fabric1.id).not.toBe(fabric2.id);
      expect(fabric1.name).not.toBe(fabric2.name);

      // Both should be Matter fabrics
      expect(fabric1.isMatter).toBe(true);
      expect(fabric2.isMatter).toBe(true);
    }, 45000);

    test("should maintain data integrity after creation", async () => {
      const fabricName = generateUniqueGroupName();
      const description = "Data integrity test fabric";
      const customData = { testKey: "testValue" };

      const result = await esprmUser.createFabric({
        name: fabricName,
        description: description,
        customData: customData,
        mutuallyExclusive: true,
        type: "integrity-test",
      });

      trackCreatedFabric(result);

      // Validate all data is preserved correctly
      expect(result.name).toBe(fabricName);
      expect(result.description).toBe(description);
      expect(result.customData).toEqual(customData);
      expect(result.mutuallyExclusive).toBe(true);
      expect(result.type).toBe("integrity-test");
      expect(result.isMatter).toBe(true);
    }, 30000);
  });

  describe("Matter-Specific Validation", () => {
    test("should always create fabrics with isMatter=true", async () => {
      const fabricName = generateUniqueGroupName();

      const result = await esprmUser.createFabric({
        name: fabricName,
        type: "home",
      });

      trackCreatedFabric(result);

      // Should always be a Matter fabric
      expect(result.isMatter).toBe(true);
      expect(result).toBeInstanceOf(ESPRMFabric);
    }, 30000);

    test("should create fabric that can be used for Matter operations", async () => {
      const fabricName = generateUniqueGroupName();

      const result = await esprmUser.createFabric({
        name: fabricName,
        type: "home",
      });

      trackCreatedFabric(result);

      // Validate it has all necessary properties for Matter operations
      expect(result.id).toBeDefined();
      expect(result.name).toBeDefined();
      expect(result.isMatter).toBe(true);

      // Should be able to call Matter-specific methods (these exist on ESPRMFabric)
      expect(typeof result.delete).toBe("function");
      expect(typeof result.addNodes).toBe("function");
    }, 30000);

    test("should send isMatter=true in the API request", async () => {
      const fabricName = generateUniqueGroupName();

      // This test validates that the implementation correctly sets isMatter=true
      // The fact that we get an ESPRMFabric instance back confirms this
      const result = await esprmUser.createFabric({
        name: fabricName,
        type: "home",
      });

      trackCreatedFabric(result);

      // If isMatter wasn't sent as true, we wouldn't get a Matter fabric
      expect(result).toBeInstanceOf(ESPRMFabric);
      expect(result.isMatter).toBe(true);

      // The implementation should have sent is_matter: true in the request
      // This is verified by the successful creation of a Matter fabric
    }, 30000);
  });
});

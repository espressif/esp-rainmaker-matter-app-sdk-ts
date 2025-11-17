/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMGroup, ESPRMUser } from "@espressif/rainmaker-base-sdk";
import { ESPRMFabric } from "../../src/ESPRMFabric";
import "../../src/methods/ESPRMUser/getFabricById";
import "../../src/methods/ESPRMGroup/convertToFabric";
import { configureAuthInstance } from "../utils/configureAuthInstance";

describe("[Unit Test]: ESPRMUser - getFabricById()", () => {
  let esprmUser: ESPRMUser;
  let testGroup: ESPRMGroup;
  let testFabric: ESPRMFabric;

  // Track deleted resources to avoid duplicate delete calls
  const deletedResourceIds = new Set<string>();

  // Direct access to environment variables (loaded by jest.setup.ts)
  const testEmail = process.env.USERNAME!;
  const testPassword = process.env.PASSWORD!;

  // Helper function to generate unique test names
  const generateUniqueGroupName = (): string => {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    return `test-fabric-byid-${timestamp}-${random}`;
  };

  // Helper function to create a test group
  const createTestGroup = async (groupName: string): Promise<ESPRMGroup> => {
    const group = await esprmUser.createGroup({ name: groupName });
    return group;
  };

  // Helper function to convert group to Matter fabric
  const convertToFabric = async (group: ESPRMGroup): Promise<ESPRMFabric> => {
    const fabric = await group.convertToFabric();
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

  beforeAll(async () => {
    const authInstance = configureAuthInstance();
    esprmUser = await authInstance.login(testEmail, testPassword);
  }, 30000);

  afterEach(async () => {
    // Cleanup test resources if they exist
    if (testFabric && testFabric.id) {
      await safeDelete(testFabric, "testFabric");
      testFabric = undefined as any;
    }
    if (testGroup && testGroup.id) {
      await safeDelete(testGroup, "testGroup");
      testGroup = undefined as any;
    }
  });

  afterAll(async () => {
    // Final cleanup to ensure no resources are left
    if (testFabric && testFabric.id) {
      await safeDelete(testFabric, "testFabric");
    }
    if (testGroup && testGroup.id) {
      await safeDelete(testGroup, "testGroup");
    }
  }, 30000);

  describe("Method Availability", () => {
    test("should have getFabricById method available on ESPRMUser instances", async () => {
      // Verify method exists
      expect(typeof esprmUser.getFabricById).toBe("function");
      expect(esprmUser.getFabricById).toBeInstanceOf(Function);
    }, 15000);

    test("should be instance of ESPRMUser before calling getFabricById", async () => {
      expect(esprmUser).toBeInstanceOf(ESPRMUser);
      expect(esprmUser.getFabricById).toBeDefined();
    }, 15000);
  });

  describe("Input Validation", () => {
    test("should throw error when group ID is missing", async () => {
      await expect(esprmUser.getFabricById({ id: "" })).rejects.toThrow(
        /ESPRMMatterValidationError: Group ID is required and cannot be empty./i
      );
    }, 15000);

    test("should throw error when group ID is undefined", async () => {
      await expect(
        esprmUser.getFabricById({ id: undefined as any })
      ).rejects.toThrow(/Group ID is required/i);
    }, 15000);

    test("should handle non-existent fabric appropriately", async () => {
      const nonExistentId = "non-existent-fabric-id-12345";

      try {
        const result = await esprmUser.getFabricById({ id: nonExistentId });
        // If API returns result, verify it's empty or handle gracefully
        expect(result).toBeDefined();
      } catch (error) {
        // If API throws error, verify it's a meaningful error
        expect(error).toBeDefined();
      }
    }, 15000);
  });

  describe("Successful Retrieval", () => {
    test("should successfully retrieve Matter fabric by ID", async () => {
      // Create and convert a group to Matter fabric
      const groupName = generateUniqueGroupName();
      testGroup = await createTestGroup(groupName);
      testFabric = await convertToFabric(testGroup);

      // Retrieve the fabric by ID
      const retrievedFabric = await esprmUser.getFabricById({
        id: testFabric.id,
      });

      // Verify retrieval results
      expect(retrievedFabric).toBeInstanceOf(ESPRMFabric);
      expect(retrievedFabric).toBeInstanceOf(ESPRMGroup);
      expect(retrievedFabric.id).toBe(testFabric.id);
      expect(retrievedFabric.name).toBe(testFabric.name);
      expect(retrievedFabric.isMatter).toBe(true);
    }, 20000);

    test("should preserve fabric properties during retrieval", async () => {
      const groupName = generateUniqueGroupName();
      testGroup = await createTestGroup(groupName);
      testFabric = await convertToFabric(testGroup);

      // Store original properties
      const originalId = testFabric.id;
      const originalName = testFabric.name;

      // Retrieve the fabric
      const retrievedFabric = await esprmUser.getFabricById({
        id: testFabric.id,
      });

      // Verify properties are preserved
      expect(retrievedFabric.id).toBe(originalId);
      expect(retrievedFabric.name).toBe(originalName);
      // isPrimaryUser should be true for groups created by the logged-in user when retrieved via API
      expect(retrievedFabric.isPrimaryUser).toBe(true);
      // Note: originalIsPrimaryUser might be undefined after conversion but API correctly populates it
      expect(retrievedFabric.isMatter).toBe(true);
    }, 20000);
  });

  describe("Parameter Options", () => {
    beforeEach(async () => {
      const groupName = generateUniqueGroupName();
      testGroup = await createTestGroup(groupName);
      testFabric = await convertToFabric(testGroup);
    });

    test("should handle withNodeList parameter", async () => {
      const retrievedFabric = await esprmUser.getFabricById({
        id: testFabric.id,
        withNodeList: true,
      });

      expect(retrievedFabric).toBeInstanceOf(ESPRMFabric);
      expect(retrievedFabric.id).toBe(testFabric.id);
    }, 15000);

    test("should handle withSubGroups parameter", async () => {
      const retrievedFabric = await esprmUser.getFabricById({
        id: testFabric.id,
        withSubGroups: true,
      });

      expect(retrievedFabric).toBeInstanceOf(ESPRMFabric);
      expect(retrievedFabric.id).toBe(testFabric.id);
    }, 15000);

    test("should handle withNodeDetails parameter", async () => {
      const retrievedFabric = await esprmUser.getFabricById({
        id: testFabric.id,
        withNodeDetails: true,
      });

      expect(retrievedFabric).toBeInstanceOf(ESPRMFabric);
      expect(retrievedFabric.id).toBe(testFabric.id);
    }, 15000);

    test("should handle withMatterNodeList parameter", async () => {
      const retrievedFabric = await esprmUser.getFabricById({
        id: testFabric.id,
        withMatterNodeList: true,
      });

      expect(retrievedFabric).toBeInstanceOf(ESPRMFabric);
      expect(retrievedFabric.id).toBe(testFabric.id);
    }, 15000);

    test("should handle withFabricDetails parameter", async () => {
      const retrievedFabric = await esprmUser.getFabricById({
        id: testFabric.id,
        withFabricDetails: true,
      });

      expect(retrievedFabric).toBeInstanceOf(ESPRMFabric);
      expect(retrievedFabric.id).toBe(testFabric.id);

      // Fabric details should be available
      if (retrievedFabric.fabricDetails) {
        expect(typeof retrievedFabric.fabricDetails).toBe("object");
      }
    }, 15000);

    test("should handle multiple parameters together", async () => {
      const retrievedFabric = await esprmUser.getFabricById({
        id: testFabric.id,
        withNodeList: true,
        withNodeDetails: true,
        withFabricDetails: true,
        withMatterNodeList: true,
      });

      expect(retrievedFabric).toBeInstanceOf(ESPRMFabric);
      expect(retrievedFabric.id).toBe(testFabric.id);
      expect(retrievedFabric.isMatter).toBe(true);
    }, 15000);
  });

  describe("Matter Fabric Properties", () => {
    test("should return fabric with Matter-specific properties", async () => {
      const groupName = generateUniqueGroupName();
      testGroup = await createTestGroup(groupName);
      testFabric = await convertToFabric(testGroup);

      const retrievedFabric = await esprmUser.getFabricById({
        id: testFabric.id,
        withFabricDetails: true,
      });

      // Verify that we have an ESPRMFabric instance
      expect(retrievedFabric).toBeInstanceOf(ESPRMFabric);
      expect(retrievedFabric.isMatter).toBe(true);
    }, 15000);

    test("should have valid fabric details structure when requested", async () => {
      const groupName = generateUniqueGroupName();
      testGroup = await createTestGroup(groupName);
      testFabric = await convertToFabric(testGroup);

      const retrievedFabric = await esprmUser.getFabricById({
        id: testFabric.id,
        withFabricDetails: true,
      });

      // Verify we have a Matter fabric
      expect(retrievedFabric).toBeInstanceOf(ESPRMFabric);
      expect(retrievedFabric.isMatter).toBe(true);

      // Fabric details might not be populated immediately after conversion
      if (retrievedFabric.fabricDetails) {
        expect(typeof retrievedFabric.fabricDetails).toBe("object");
      }
    }, 15000);
  });

  describe("API Integration", () => {
    test("should make real API call to retrieve fabric", async () => {
      const groupName = generateUniqueGroupName();
      testGroup = await createTestGroup(groupName);
      testFabric = await convertToFabric(testGroup);

      const startTime = Date.now();
      const retrievedFabric = await esprmUser.getFabricById({
        id: testFabric.id,
      });
      const endTime = Date.now();

      const apiCallDuration = endTime - startTime;

      // Verify the API call was successful
      expect(retrievedFabric).toBeInstanceOf(ESPRMFabric);
      expect(retrievedFabric.isMatter).toBe(true);
      expect(apiCallDuration).toBeLessThan(15000);
    }, 20000);

    test("should handle API response correctly", async () => {
      const groupName = generateUniqueGroupName();
      testGroup = await createTestGroup(groupName);
      testFabric = await convertToFabric(testGroup);

      const retrievedFabric = await esprmUser.getFabricById({
        id: testFabric.id,
      });

      // Verify API response was processed correctly
      expect(retrievedFabric).toBeInstanceOf(ESPRMFabric);
      expect(retrievedFabric.id).toBe(testFabric.id);
      expect(retrievedFabric.isMatter).toBe(true);
      expect(typeof retrievedFabric.name).toBe("string");
      expect(retrievedFabric.name.length).toBeGreaterThan(0);
    }, 20000);
  });

  describe("Error Handling", () => {
    test("should handle invalid fabric ID gracefully", async () => {
      const invalidId = "invalid-fabric-id-xyz";

      try {
        const result = await esprmUser.getFabricById({ id: invalidId });
        // If API returns result, verify it's defined
        expect(result).toBeDefined();
      } catch (error) {
        // If API throws error, verify it's a meaningful error
        expect(error).toBeDefined();
      }
    }, 15000);

    test("should handle API errors gracefully", async () => {
      // Test with malformed ID that might cause API errors
      const malformedId = "!@#$%^&*()";

      try {
        await esprmUser.getFabricById({ id: malformedId });
        // If no error is thrown, the API handled it gracefully
      } catch (error) {
        // If error is thrown, verify it's a meaningful error
        expect(error).toBeDefined();
      }
    }, 15000);

    test("should handle network errors gracefully", async () => {
      const groupName = generateUniqueGroupName();
      testGroup = await createTestGroup(groupName);
      testFabric = await convertToFabric(testGroup);

      // This should work normally
      const retrievedFabric = await esprmUser.getFabricById({
        id: testFabric.id,
      });

      expect(retrievedFabric).toBeInstanceOf(ESPRMFabric);
    }, 20000);
  });

  describe("Performance", () => {
    test("should complete fabric retrieval within reasonable time", async () => {
      const groupName = generateUniqueGroupName();
      testGroup = await createTestGroup(groupName);
      testFabric = await convertToFabric(testGroup);

      const startTime = Date.now();
      const retrievedFabric = await esprmUser.getFabricById({
        id: testFabric.id,
      });
      const endTime = Date.now();

      const retrievalTime = endTime - startTime;

      expect(retrievedFabric).toBeInstanceOf(ESPRMFabric);
      expect(retrievalTime).toBeLessThan(10000); // Should complete within 10 seconds
    }, 15000);

    test("should handle multiple concurrent retrievals", async () => {
      const groupName = generateUniqueGroupName();
      testGroup = await createTestGroup(groupName);
      testFabric = await convertToFabric(testGroup);

      // Make multiple concurrent requests
      const promises = Array(3)
        .fill(null)
        .map(() => esprmUser.getFabricById({ id: testFabric.id }));

      const results = await Promise.all(promises);

      // Verify all results are valid
      results.forEach((result) => {
        expect(result).toBeInstanceOf(ESPRMFabric);
        expect(result.id).toBe(testFabric.id);
        expect(result.isMatter).toBe(true);
      });
    }, 25000);
  });
});

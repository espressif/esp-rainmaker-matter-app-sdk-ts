/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMGroup, ESPRMUser } from "@espressif/rainmaker-base-sdk";
import { ESPRMFabric } from "../../src/ESPRMFabric";
import "../../src/methods/ESPRMGroup/ConvertToFabric";
import { configureAuthInstance } from "../utils/configureAuthInstance";
import { describeIntegration } from "../utils/integrationTest";

describeIntegration("[Unit Test]: ESPRMGroup - convertToFabric()", () => {
  let esprmUser: ESPRMUser;
  let testGroup: ESPRMGroup;

  // Track deleted resources to avoid duplicate delete calls
  const deletedResourceIds = new Set<string>();

  // Direct access to environment variables (loaded by jest.setup.ts)
  const testEmail = process.env.USERNAME!;
  const testPassword = process.env.PASSWORD!;

  // Helper function to generate unique test names
  const generateUniqueGroupName = (): string => {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    return `test-matter-conversion-${timestamp}-${random}`;
  };

  // Helper function to create a test group
  const createTestGroup = async (groupName: string): Promise<ESPRMGroup> => {
    const group = await esprmUser.createGroup({ name: groupName });
    return group;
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
    // Cleanup test group/fabric if it exists
    // Note: testGroup might be a fabric after conversion, but delete() works on both
    if (testGroup && testGroup.id) {
      await safeDelete(testGroup, "testGroup");
      testGroup = undefined as any;
    }
  });

  afterAll(async () => {
    // Final cleanup to ensure no resources are left
    if (testGroup && testGroup.id) {
      await safeDelete(testGroup, "testGroup");
    }
  }, 30000);

  describe("Method Availability", () => {
    test("should have convertToFabric method available on ESPRMGroup instances", async () => {
      // Create a test group first
      const groupName = generateUniqueGroupName();
      testGroup = await createTestGroup(groupName);

      // Verify method exists
      expect(typeof testGroup.convertToFabric).toBe("function");
      expect(testGroup.convertToFabric).toBeInstanceOf(Function);
    }, 15000);

    test("should be instance of ESPRMGroup before conversion", async () => {
      const groupName = generateUniqueGroupName();
      testGroup = await createTestGroup(groupName);

      expect(testGroup).toBeInstanceOf(ESPRMGroup);
      expect(testGroup.id).toBeDefined();
      expect(testGroup.name).toBe(groupName);

      // Check both possible values: false or undefined (both mean "not a Matter fabric")
      expect(
        testGroup.isMatter === false || testGroup.isMatter === undefined
      ).toBe(true);
    }, 15000);
  });

  describe("Input Validation", () => {
    test("should throw error when trying to convert already Matter-enabled group", async () => {
      // Create a regular group first
      const groupName = generateUniqueGroupName();
      testGroup = await createTestGroup(groupName);

      // Convert it to Matter fabric
      const fabric = await testGroup.convertToFabric();

      // Try to convert again - should throw error
      await expect(fabric.convertToFabric()).rejects.toThrow(
        /ESPRMMatterFabricError.*fabric/i
      );
    }, 15000);
  });

  describe("Successful Conversion", () => {
    test("should successfully convert regular group to Matter fabric", async () => {
      const groupName = generateUniqueGroupName();
      testGroup = await createTestGroup(groupName);

      // Verify initial state - group should not be a Matter fabric initially
      expect(
        testGroup.isMatter === false || testGroup.isMatter === undefined
      ).toBe(true);

      // Perform conversion
      const fabric = await testGroup.convertToFabric();

      // Verify conversion results
      expect(fabric).toBeInstanceOf(ESPRMFabric);
      expect(fabric).toBeInstanceOf(ESPRMGroup);
      expect(fabric.id).toBe(testGroup.id);
      expect(fabric.name).toBe(testGroup.name);

      // After conversion, should be a Matter fabric
      expect(fabric.isMatter).toBe(true);

      // Update testGroup reference for cleanup
      testGroup = fabric;
    }, 15000);

    test("should preserve group properties during conversion", async () => {
      const groupName = generateUniqueGroupName();
      testGroup = await createTestGroup(groupName);

      // Store original properties
      const originalId = testGroup.id;
      const originalName = testGroup.name;
      const originalIsPrimaryUser = testGroup.isPrimaryUser;

      // Convert to Matter fabric
      const fabric = await testGroup.convertToFabric();

      // Verify properties are preserved
      expect(fabric.id).toBe(originalId);
      expect(fabric.name).toBe(originalName);
      expect(fabric.isPrimaryUser).toBe(originalIsPrimaryUser);
      expect(fabric.isMatter).toBe(true); // This should change

      testGroup = fabric;
    }, 15000);
  });

  describe("Matter Fabric Properties", () => {
    test("should initialize Matter-specific properties after conversion", async () => {
      const groupName = generateUniqueGroupName();
      testGroup = await createTestGroup(groupName);

      const fabric = await testGroup.convertToFabric();

      // Verify that we have an ESPRMFabric instance
      expect(fabric).toBeInstanceOf(ESPRMFabric);

      // The key verification is that we have a Matter fabric instance
      expect(fabric.isMatter).toBe(true);

      testGroup = fabric;
    }, 15000);

    test("should have valid fabric details structure", async () => {
      const groupName = generateUniqueGroupName();
      testGroup = await createTestGroup(groupName);

      const fabric = await testGroup.convertToFabric();

      // Verify we have a Matter fabric
      expect(fabric).toBeInstanceOf(ESPRMFabric);
      expect(fabric.isMatter).toBe(true);

      // Fabric details might not be populated immediately after conversion
      if (fabric.fabricDetails) {
        expect(typeof fabric.fabricDetails).toBe("object");
      }

      testGroup = fabric;
    }, 15000);
  });

  describe("API Integration", () => {
    test("should make API call to convert group", async () => {
      const groupName = generateUniqueGroupName();
      testGroup = await createTestGroup(groupName);

      const startTime = Date.now();
      const fabric = await testGroup.convertToFabric();
      const endTime = Date.now();

      const apiCallDuration = endTime - startTime;

      // Verify the conversion was successful
      expect(fabric.isMatter).toBe(true);
      expect(apiCallDuration).toBeLessThan(15000);

      testGroup = fabric;
    }, 15000);

    test("should handle API response correctly", async () => {
      const groupName = generateUniqueGroupName();
      testGroup = await createTestGroup(groupName);

      const fabric = await testGroup.convertToFabric();

      // Verify API response was processed correctly
      expect(fabric).toBeInstanceOf(ESPRMFabric);
      expect(fabric.id).toBe(testGroup.id);
      expect(fabric.isMatter).toBe(true);

      testGroup = fabric;
    }, 15000);
  });

  describe("Error Handling", () => {
    test("should handle invalid operations gracefully", async () => {
      const groupName = generateUniqueGroupName();
      testGroup = await createTestGroup(groupName);

      // Convert to Matter fabric first
      const fabric = await testGroup.convertToFabric();

      // Now test error handling: try to convert an already-converted Matter fabric
      await expect(fabric.convertToFabric()).rejects.toThrow(
        /ESPRMMatterFabricError.*fabric/i
      );

      testGroup = fabric; // Update for cleanup
    }, 15000);
  });

  describe("Performance", () => {
    test("should complete conversion within reasonable time", async () => {
      const groupName = generateUniqueGroupName();
      testGroup = await createTestGroup(groupName);

      const startTime = Date.now();
      const fabric = await testGroup.convertToFabric();
      const endTime = Date.now();

      const conversionTime = endTime - startTime;

      expect(fabric).toBeInstanceOf(ESPRMFabric);
      expect(conversionTime).toBeLessThan(10000); // Should complete within 10 seconds

      testGroup = fabric;
    }, 15000);
  });
});

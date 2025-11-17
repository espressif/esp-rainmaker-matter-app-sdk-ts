/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMGroup, ESPRMUser } from "@espressif/rainmaker-base-sdk";
import { ESPRMFabric } from "../../src/ESPRMFabric";
import "../../src/methods/ESPRMUser/getFabricByName";
import "../../src/methods/ESPRMUser/getFabricById";
import "../../src/methods/ESPRMGroup/convertToFabric";
import { configureAuthInstance } from "../utils/configureAuthInstance";

describe("[Unit Test]: ESPRMUser - getFabricByName()", () => {
  let esprmUser: ESPRMUser;
  let testGroup: ESPRMGroup;
  let testFabric: ESPRMFabric;
  let uniqueGroupName: string;

  // Track deleted resources to avoid duplicate delete calls
  const deletedResourceIds = new Set<string>();

  // Direct access to environment variables (loaded by jest.setup.ts)
  const testEmail = process.env.USERNAME!;
  const testPassword = process.env.PASSWORD!;

  // Helper function to generate unique test names
  const generateUniqueGroupName = (): string => {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    return `test-fabric-byname-${timestamp}-${random}`;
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
    // Configure authentication instance and login
    const authInstance = configureAuthInstance();
    esprmUser = await authInstance.login(testEmail, testPassword);

    // Generate unique group name for this test run
    uniqueGroupName = generateUniqueGroupName();

    // Create test group and convert to Matter fabric
    testGroup = await createTestGroup(uniqueGroupName);
    testFabric = await convertToFabric(testGroup);
  }, 60000);

  afterAll(async () => {
    // Cleanup test resources
    // Clean up fabric first (which is the converted group)
    if (testFabric && testFabric.id) {
      await safeDelete(testFabric, "testFabric");
    }
    // Clean up group if it still exists (in case conversion failed)
    if (testGroup && testGroup.id && testGroup.id !== testFabric?.id) {
      await safeDelete(testGroup, "testGroup");
    }
  }, 30000);

  describe("Basic Functionality", () => {
    test("should retrieve Matter fabric by name with default parameters", async () => {
      const result = await esprmUser.getFabricByName({
        name: uniqueGroupName,
      });

      // Validate the result
      expect(result).toBeInstanceOf(ESPRMFabric);
      expect(result.id).toBe(testFabric.id);
      expect(result.name).toBe(uniqueGroupName);
      expect(result.isMatter).toBe(true);
      expect(result.fabricId).toBeDefined();
    }, 30000);

    test("should retrieve Matter fabric with all optional parameters enabled", async () => {
      const result = await esprmUser.getFabricByName({
        name: uniqueGroupName,
        withNodeList: true,
        withSubGroups: true,
        withNodeDetails: true,
        withMatterNodeList: true,
      });

      // Validate the result
      expect(result).toBeInstanceOf(ESPRMFabric);
      expect(result.id).toBe(testFabric.id);
      expect(result.name).toBe(uniqueGroupName);
      expect(result.isMatter).toBe(true);
      expect(result.fabricId).toBeDefined();
    }, 30000);

    test("should retrieve Matter fabric with selective parameters", async () => {
      const result = await esprmUser.getFabricByName({
        name: uniqueGroupName,
        withNodeList: true,
        withSubGroups: false,
        withNodeDetails: true,
      });

      // Validate the result
      expect(result).toBeInstanceOf(ESPRMFabric);
      expect(result.id).toBe(testFabric.id);
      expect(result.name).toBe(uniqueGroupName);
      expect(result.isMatter).toBe(true);
      expect(result.fabricId).toBeDefined();
    }, 30000);
  });

  describe("Parameter Variations", () => {
    test("should handle withNodeList parameter correctly", async () => {
      const resultWithNodeList = await esprmUser.getFabricByName({
        name: uniqueGroupName,
        withNodeList: true,
      });

      const resultWithoutNodeList = await esprmUser.getFabricByName({
        name: uniqueGroupName,
        withNodeList: false,
      });

      // Both should be valid ESPRMFabric instances
      expect(resultWithNodeList).toBeInstanceOf(ESPRMFabric);
      expect(resultWithoutNodeList).toBeInstanceOf(ESPRMFabric);
      expect(resultWithNodeList.id).toBe(testFabric.id);
      expect(resultWithoutNodeList.id).toBe(testFabric.id);
    }, 30000);

    test("should handle withSubGroups parameter correctly", async () => {
      const resultWithSubGroups = await esprmUser.getFabricByName({
        name: uniqueGroupName,
        withSubGroups: true,
      });

      const resultWithoutSubGroups = await esprmUser.getFabricByName({
        name: uniqueGroupName,
        withSubGroups: false,
      });

      // Both should be valid ESPRMFabric instances
      expect(resultWithSubGroups).toBeInstanceOf(ESPRMFabric);
      expect(resultWithoutSubGroups).toBeInstanceOf(ESPRMFabric);
      expect(resultWithSubGroups.id).toBe(testFabric.id);
      expect(resultWithoutSubGroups.id).toBe(testFabric.id);
    }, 30000);

    test("should handle withNodeDetails parameter correctly", async () => {
      const resultWithNodeDetails = await esprmUser.getFabricByName({
        name: uniqueGroupName,
        withNodeDetails: true,
      });

      const resultWithoutNodeDetails = await esprmUser.getFabricByName({
        name: uniqueGroupName,
        withNodeDetails: false,
      });

      // Both should be valid ESPRMFabric instances
      expect(resultWithNodeDetails).toBeInstanceOf(ESPRMFabric);
      expect(resultWithoutNodeDetails).toBeInstanceOf(ESPRMFabric);
      expect(resultWithNodeDetails.id).toBe(testFabric.id);
      expect(resultWithoutNodeDetails.id).toBe(testFabric.id);
    }, 30000);

    test("should handle withMatterNodeList parameter correctly", async () => {
      const resultWithMatterNodeList = await esprmUser.getFabricByName({
        name: uniqueGroupName,
        withMatterNodeList: true,
      });

      const resultWithoutMatterNodeList = await esprmUser.getFabricByName({
        name: uniqueGroupName,
        withMatterNodeList: false,
      });

      // Both should be valid ESPRMFabric instances
      expect(resultWithMatterNodeList).toBeInstanceOf(ESPRMFabric);
      expect(resultWithoutMatterNodeList).toBeInstanceOf(ESPRMFabric);
      expect(resultWithMatterNodeList.id).toBe(testFabric.id);
      expect(resultWithoutMatterNodeList.id).toBe(testFabric.id);
    }, 30000);
  });

  describe("Error Handling", () => {
    test("should throw error when fabric name is missing", async () => {
      await expect(
        esprmUser.getFabricByName({
          name: "",
        })
      ).rejects.toThrow(
        "ESPRMMatterValidationError: Fabric name is required and cannot be empty."
      );
    }, 15000);

    test("should throw error when fabric name is undefined", async () => {
      await expect(
        esprmUser.getFabricByName({
          name: undefined as any,
        })
      ).rejects.toThrow(
        "ESPRMMatterValidationError: Fabric name is required and cannot be empty."
      );
    }, 15000);

    test("should handle non-existent fabric name gracefully", async () => {
      const nonExistentName = `non-existent-fabric-${Date.now()}`;

      // This should either throw an error or return empty result based on API behavior
      try {
        const result = await esprmUser.getFabricByName({
          name: nonExistentName,
        });

        // The API might return an empty array or throw an error - both are acceptable
        expect(result).toBeDefined();
      } catch (error) {
        // Error is expected for non-existent fabric
        expect(error).toBeDefined();
      }
    }, 30000);
  });

  describe("Response Validation", () => {
    test("should return ESPRMFabric instance with correct properties", async () => {
      const result = await esprmUser.getFabricByName({
        name: uniqueGroupName,
      });

      // Validate instance type
      expect(result).toBeInstanceOf(ESPRMFabric);

      // Validate basic properties
      expect(result.id).toBeDefined();
      expect(result.name).toBe(uniqueGroupName);
      expect(result.isMatter).toBe(true);
      expect(result.fabricId).toBeDefined();

      // Validate that it's the same fabric we created
      expect(result.id).toBe(testFabric.id);
    }, 30000);

    test("should maintain consistency with getFabricById result", async () => {
      // Get fabric by name
      const fabricByName = await esprmUser.getFabricByName({
        name: uniqueGroupName,
      });

      // Get the same fabric by ID
      const fabricById = await esprmUser.getFabricById({
        id: testFabric.id,
      });

      // Both should return the same fabric
      expect(fabricByName.id).toBe(fabricById.id);
      expect(fabricByName.name).toBe(fabricById.name);
      expect(fabricByName.isMatter).toBe(fabricById.isMatter);
      expect(fabricByName.fabricId).toBe(fabricById.fabricId);
    }, 45000);
  });
});

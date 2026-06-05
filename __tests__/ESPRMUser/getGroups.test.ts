/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMGroup, ESPRMUser, ESPPaginatedGroupsResponse } from "@espressif/rainmaker-base-sdk";
import { ESPRMFabric } from "../../src/ESPRMFabric";
import "../../src/methods/ESPRMUser/GetGroups";
import "../../src/methods/ESPRMGroup/ConvertToFabric";
import { configureAuthInstance } from "../utils/configureAuthInstance";
import { describeIntegration } from "../utils/integrationTest";

const regularGroups = (result: ESPPaginatedGroupsResponse) =>
  result.groups.filter((group) => !group.isMatter);

const matterGroups = (result: ESPPaginatedGroupsResponse): ESPRMFabric[] =>
  result.groups.filter((group) => group.isMatter) as ESPRMFabric[];

describeIntegration("[Unit Test]: ESPRMUser - getGroups()", () => {
  let esprmUser: ESPRMUser;
  let testGroups: ESPRMGroup[] = [];
  let testFabrics: ESPRMFabric[] = [];

  // Track deleted resources to avoid duplicate delete calls
  const deletedResourceIds = new Set<string>();

  // Direct access to environment variables (loaded by jest.setup.ts)
  const testEmail = process.env.USERNAME!;
  const testPassword = process.env.PASSWORD!;

  // Helper function to generate unique test names
  const generateUniqueGroupName = (prefix: string): string => {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    return `${prefix}-${timestamp}-${random}`;
  };

  // Helper function to create a test group
  const createTestGroup = async (groupName: string): Promise<ESPRMGroup> => {
    const group = await esprmUser.createGroup({ name: groupName });
    testGroups.push(group);
    return group;
  };

  // Helper function to convert group to Matter fabric
  const convertToFabric = async (group: ESPRMGroup): Promise<ESPRMFabric> => {
    const fabric = await group.convertToFabric();
    // Remove from groups list since it's now a fabric
    testGroups = testGroups.filter((g) => g.id !== group.id);
    testFabrics.push(fabric);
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
    // Cleanup Matter fabrics first
    for (const fabric of testFabrics) {
      await safeDelete(fabric, "fabric");
    }

    // Cleanup regular groups (those that weren't converted)
    for (const group of testGroups) {
      await safeDelete(group, "group");
    }

    testGroups = [];
    testFabrics = [];
  };

  beforeAll(async () => {
    // Configure authentication instance and login
    const authInstance = configureAuthInstance();
    esprmUser = await authInstance.login(testEmail, testPassword);

    // Create test data: 2 regular groups and 2 Matter fabrics
    await createTestGroup(generateUniqueGroupName("test-regular-group"));
    await createTestGroup(generateUniqueGroupName("test-regular-group"));

    const fabricGroup1 = await createTestGroup(
      generateUniqueGroupName("test-fabric-group")
    );
    const fabricGroup2 = await createTestGroup(
      generateUniqueGroupName("test-fabric-group")
    );

    await convertToFabric(fabricGroup1);
    await convertToFabric(fabricGroup2);
  }, 120000);

  afterAll(async () => {
    // Cleanup test resources
    await cleanupTestResources();
  }, 60000);

  describe("Basic Functionality", () => {
    test("should retrieve groups and fabrics with no parameters", async () => {
      const result = await esprmUser.getGroups();

      // Validate the result structure
      expect(result).toBeDefined();
      expect(result.groups).toBeDefined();
      expect(matterGroups(result)).toBeDefined();
      expect(result.hasNext).toBeDefined();
      expect(Array.isArray(result.groups)).toBe(true);
      expect(Array.isArray(matterGroups(result))).toBe(true);
      expect(typeof result.hasNext).toBe("boolean");

      // Should contain our test data
      expect(result.groups.length).toBeGreaterThan(0);

      // Validate instances
      regularGroups(result).forEach((group) => {
        expect(group).toBeInstanceOf(ESPRMGroup);
        expect(group.isMatter).toBe(false);
      });

      matterGroups(result).forEach((fabric) => {
        expect(fabric).toBeInstanceOf(ESPRMFabric);
        expect(fabric.isMatter).toBe(true);
      });
    }, 30000);

    test("should retrieve groups and fabrics with all optional parameters", async () => {
      const result = await esprmUser.getGroups({
        withNodeList: true,
        withNodeDetails: true,
        withFabricDetails: true,
        resultCount: 10,
      });

      // Validate the result structure
      expect(result).toBeDefined();
      expect(result.groups).toBeDefined();
      expect(matterGroups(result)).toBeDefined();
      expect(result.hasNext).toBeDefined();
      expect(Array.isArray(result.groups)).toBe(true);
      expect(Array.isArray(matterGroups(result))).toBe(true);

      // Should respect resultCount limit (if there are enough items)
      const totalItems = result.groups.length;
      expect(totalItems).toBeLessThanOrEqual(10);

      // Validate instances
      result.groups.forEach((group) => {
        expect(group).toBeInstanceOf(ESPRMGroup);
      });

      matterGroups(result).forEach((fabric) => {
        expect(fabric).toBeInstanceOf(ESPRMFabric);
      });
    }, 30000);

    test("should retrieve groups and fabrics with selective parameters", async () => {
      const result = await esprmUser.getGroups({
        withNodeList: true,
        resultCount: 5,
      });

      // Validate the result structure
      expect(result).toBeDefined();
      expect(result.groups).toBeDefined();
      expect(matterGroups(result)).toBeDefined();
      expect(result.hasNext).toBeDefined();

      // Should respect resultCount limit
      const totalItems = result.groups.length;
      expect(totalItems).toBeLessThanOrEqual(5);
    }, 30000);
  });

  describe("Parameter Variations", () => {
    test("should handle withNodeList parameter correctly", async () => {
      const resultWithNodeList = await esprmUser.getGroups({
        withNodeList: true,
      });

      const resultWithoutNodeList = await esprmUser.getGroups({
        withNodeList: false,
      });

      // Both should return valid responses
      expect(resultWithNodeList).toBeDefined();
      expect(resultWithoutNodeList).toBeDefined();
      expect(Array.isArray(resultWithNodeList.groups)).toBe(true);
      expect(Array.isArray(matterGroups(resultWithNodeList))).toBe(true);
      expect(Array.isArray(resultWithoutNodeList.groups)).toBe(true);
      expect(Array.isArray(matterGroups(resultWithoutNodeList))).toBe(true);
    }, 30000);

    test("should handle withNodeDetails parameter correctly", async () => {
      const resultWithNodeDetails = await esprmUser.getGroups({
        withNodeDetails: true,
      });

      const resultWithoutNodeDetails = await esprmUser.getGroups({
        withNodeDetails: false,
      });

      expect(resultWithNodeDetails).toBeDefined();
      expect(resultWithoutNodeDetails).toBeDefined();
      expect(Array.isArray(resultWithNodeDetails.groups)).toBe(true);
      expect(Array.isArray(resultWithoutNodeDetails.groups)).toBe(true);
    }, 30000);

    test("should handle withFabricDetails parameter correctly", async () => {
      const resultWithFabricDetails = await esprmUser.getGroups({
        withFabricDetails: true,
      });

      const resultWithoutFabricDetails = await esprmUser.getGroups({
        withFabricDetails: false,
      });

      // Both should return valid responses
      expect(resultWithFabricDetails).toBeDefined();
      expect(resultWithoutFabricDetails).toBeDefined();
      expect(Array.isArray(resultWithFabricDetails.groups)).toBe(true);
      expect(Array.isArray(matterGroups(resultWithFabricDetails))).toBe(true);
      expect(Array.isArray(resultWithoutFabricDetails.groups)).toBe(true);
      expect(Array.isArray(matterGroups(resultWithoutFabricDetails))).toBe(true);
    }, 30000);

    test("should handle resultCount parameter correctly", async () => {
      const resultWith2Items = await esprmUser.getGroups({
        resultCount: 2,
      });

      const resultWith5Items = await esprmUser.getGroups({
        resultCount: 5,
      });

      // Should respect the result count limits
      const totalItems2 =
        resultWith2Items.groups.length;
      const totalItems5 =
        resultWith5Items.groups.length;

      expect(totalItems2).toBeLessThanOrEqual(2);
      expect(totalItems5).toBeLessThanOrEqual(5);

      // If there are more items available, the 5-item result should have more or equal items than 2-item result
      if (resultWith2Items.hasNext) {
        expect(totalItems5).toBeGreaterThanOrEqual(totalItems2);
      }
    }, 30000);
  });

  describe("Pagination", () => {
    test("should handle pagination correctly when hasNext is true", async () => {
      const firstPage = await esprmUser.getGroups({
        resultCount: 1, // Force pagination with small page size
      });

      expect(firstPage).toBeDefined();
      expect(firstPage.groups).toBeDefined();
      expect(matterGroups(firstPage)).toBeDefined();
      expect(firstPage.hasNext).toBeDefined();

      // If there's a next page, fetchNext should be available
      if (firstPage.hasNext) {
        expect(firstPage.fetchNext).toBeDefined();
        expect(typeof firstPage.fetchNext).toBe("function");

        // Test fetching next page
        const secondPage = await firstPage.fetchNext!();
        expect(secondPage).toBeDefined();
        expect(secondPage.groups).toBeDefined();
        expect(matterGroups(secondPage)).toBeDefined();
        expect(secondPage.hasNext).toBeDefined();
      }
    }, 45000);

    test("should not provide fetchNext when hasNext is false", async () => {
      const result = await esprmUser.getGroups({
        resultCount: 100, // Large page size to likely get all results
      });

      expect(result).toBeDefined();
      expect(result.hasNext).toBeDefined();

      // If there's no next page, fetchNext should not be available
      if (!result.hasNext) {
        expect(result.fetchNext).toBeUndefined();
      }
    }, 30000);

    test("should maintain consistent data structure across paginated results", async () => {
      const firstPage = await esprmUser.getGroups({
        resultCount: 2,
      });

      expect(firstPage).toBeDefined();

      if (firstPage.hasNext && firstPage.fetchNext) {
        const secondPage = await firstPage.fetchNext();

        // Both pages should have the same structure
        expect(secondPage.groups).toBeDefined();
        expect(matterGroups(secondPage)).toBeDefined();
        expect(secondPage.hasNext).toBeDefined();
        expect(Array.isArray(secondPage.groups)).toBe(true);
        expect(Array.isArray(matterGroups(secondPage))).toBe(true);

        // Validate instances in second page
        secondPage.groups.forEach((group) => {
          expect(group).toBeInstanceOf(ESPRMGroup);
        });

        matterGroups(secondPage).forEach((fabric) => {
          expect(fabric).toBeInstanceOf(ESPRMFabric);
        });
      }
    }, 45000);
  });

  describe("Response Validation", () => {
    test("should return correct instance types for groups and fabrics", async () => {
      const result = await esprmUser.getGroups();

      expect(result).toBeDefined();

      // Validate all groups are ESPRMGroup instances
      regularGroups(result).forEach((group) => {
        expect(group).toBeInstanceOf(ESPRMGroup);
        expect(group.id).toBeDefined();
        expect(group.name).toBeDefined();
        expect(group.isMatter).toBe(false);
      });

      // Validate all fabrics are ESPRMFabric instances
      matterGroups(result).forEach((fabric) => {
        expect(fabric).toBeInstanceOf(ESPRMFabric);
        expect(fabric.id).toBeDefined();
        expect(fabric.name).toBeDefined();
        expect(fabric.isMatter).toBe(true);
        expect(fabric.fabricId).toBeDefined();
      });
    }, 30000);

    test("should properly identify matter and regular groups", async () => {
      const result = await esprmUser.getGroups();

      expect(result).toBeDefined();

      regularGroups(result).forEach((group) => {
        expect(group.isMatter).toBe(false);
      });

      matterGroups(result).forEach((fabric) => {
        expect(fabric.isMatter).toBe(true);
      });
    }, 30000);

    test("should contain our test data in the results", async () => {
      const result = await esprmUser.getGroups({
        resultCount: 50, // Large enough to include our test data
      });

      expect(result).toBeDefined();

      // Should contain some of our test groups (regular groups)
      const testGroupIds = testGroups.map((g) => g.id);
      const resultGroupIds = regularGroups(result).map((g) => g.id);
      const hasTestGroups = testGroupIds.some((id) =>
        resultGroupIds.includes(id)
      );

      // Should contain some of our test fabrics
      const testFabricIds = testFabrics.map((f) => f.id);
      const resultFabricIds = matterGroups(result).map((f) => f.id);
      const hasTestFabrics = testFabricIds.some((id) =>
        resultFabricIds.includes(id)
      );

      // At least one of our test items should be found
      expect(hasTestGroups || hasTestFabrics).toBe(true);
    }, 30000);
  });

  describe("Edge Cases", () => {
    test("should handle empty request object", async () => {
      const result = await esprmUser.getGroups({});

      expect(result).toBeDefined();
      expect(result.groups).toBeDefined();
      expect(matterGroups(result)).toBeDefined();
      expect(result.hasNext).toBeDefined();
      expect(Array.isArray(result.groups)).toBe(true);
      expect(Array.isArray(matterGroups(result))).toBe(true);
    }, 30000);

    test("should handle very small resultCount", async () => {
      const result = await esprmUser.getGroups({
        resultCount: 1,
      });

      expect(result).toBeDefined();
      const totalItems = result.groups.length;
      expect(totalItems).toBeLessThanOrEqual(1);

      expect(totalItems).toBeGreaterThanOrEqual(0);
      expect(totalItems).toBeLessThanOrEqual(1);
    }, 30000);

    test("should handle large resultCount", async () => {
      const result = await esprmUser.getGroups({
        resultCount: 1000,
      });

      expect(result).toBeDefined();
      expect(result.groups).toBeDefined();
      expect(matterGroups(result)).toBeDefined();
      expect(result.hasNext).toBeDefined();
      expect(Array.isArray(result.groups)).toBe(true);
      expect(Array.isArray(matterGroups(result))).toBe(true);
    }, 30000);
  });
});

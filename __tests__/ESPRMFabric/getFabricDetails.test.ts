/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMUser, ESPRMAPIManager } from "@espressif/rainmaker-base-sdk";
import { ESPRMFabric } from "../../src/ESPRMFabric";
import "../../src/methods/ESPRMFabric/GetFabricDetails";
import "../../src/methods/ESPRMUser/CreateFabric";
import "../../src/methods/ESPRMGroup/ConvertToFabric";
import { configureAuthInstance } from "../utils/configureAuthInstance";
import { describeIntegration } from "../utils/integrationTest";

describeIntegration("[Unit Test]: ESPRMFabric - getFabricDetails()", () => {
  let esprmUser: ESPRMUser;
  let testFabrics: ESPRMFabric[] = [];
  let createdGroups: any[] = [];

  // Track deleted resources to avoid duplicate delete calls
  const deletedResourceIds = new Set<string>();

  // Direct access to environment variables (loaded by jest.setup.ts)
  const testEmail = process.env.USERNAME!;
  const testPassword = process.env.PASSWORD!;

  // Helper function to generate unique test names
  const generateUniqueGroupName = (
    prefix: string = "test-fabric-details"
  ): string => {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    return `${prefix}-${timestamp}-${random}`;
  };

  // Helper function to create a test Matter fabric
  const createTestFabric = async (): Promise<ESPRMFabric> => {
    const fabricName = generateUniqueGroupName();
    const fabric = await esprmUser.createFabric({
      name: fabricName,
      description: "Test fabric for getFabricDetails testing",
      type: "home",
    });
    testFabrics.push(fabric);
    return fabric;
  };

  // Helper function to create a Matter fabric from regular group
  const createFabricFromGroup = async (): Promise<ESPRMFabric> => {
    const groupName = generateUniqueGroupName("test-group");
    const group = await esprmUser.createGroup({ name: groupName });
    // Track the group temporarily in case conversion fails
    createdGroups.push(group);

    try {
      const fabric = await group.convertToFabric();
      // Remove from groups list since it's now a fabric
      createdGroups = createdGroups.filter((g) => g.id !== group.id);
      testFabrics.push(fabric);
      return fabric;
    } catch (error) {
      // If conversion fails, the group still exists and will be cleaned up
      throw error;
    }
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
    // Cleanup fabrics
    for (const fabric of testFabrics) {
      await safeDelete(fabric, "fabric");
    }
    testFabrics = [];

    // Cleanup groups (those that weren't converted)
    for (const group of createdGroups) {
      await safeDelete(group, "group");
    }
    createdGroups = [];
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
    test("should retrieve fabric details for a newly created Matter fabric", async () => {
      const fabric = await createTestFabric();

      const fabricDetails = await fabric.getFabricDetails();

      // Validate fabric details structure
      expect(fabricDetails).toBeDefined();
      expect(typeof fabricDetails).toBe("object");

      // Note: API currently returns snake_case, but interface expects camelCase
      // Testing actual API response structure
      const details = fabricDetails;

      // Validate all required properties are present
      expect(details.rootCa).toBeDefined();
      expect(typeof details.rootCa).toBe("string");
      expect(details.rootCa.length).toBeGreaterThan(0);

      expect(details.groupCatIdAdmin).toBeDefined();
      expect(typeof details.groupCatIdAdmin).toBe("string");

      expect(details.groupCatIdOperate).toBeDefined();
      expect(typeof details.groupCatIdOperate).toBe("string");

      expect(details.matterUserId).toBeDefined();
      expect(typeof details.matterUserId).toBe("string");

      expect(details.userCatId).toBeDefined();
      expect(typeof details.userCatId).toBe("string");

      expect(details.ipk).toBeDefined();
      expect(typeof details.ipk).toBe("string");
    }, 45000);

    test("should retrieve fabric details for a converted Matter fabric", async () => {
      const fabric = await createFabricFromGroup();

      const fabricDetails = await fabric.getFabricDetails();

      // Validate fabric details structure
      expect(fabricDetails).toBeDefined();
      expect(typeof fabricDetails).toBe("object");

      const details = fabricDetails;

      // Validate all required properties are present
      expect(details.rootCa).toBeDefined();
      expect(details.groupCatIdAdmin).toBeDefined();
      expect(details.groupCatIdOperate).toBeDefined();
      expect(details.matterUserId).toBeDefined();
      expect(details.userCatId).toBeDefined();
      expect(details.ipk).toBeDefined();
    }, 45000);

    test("should return fabric details with expected data formats", async () => {
      const fabric = await createTestFabric();

      const fabricDetails = await fabric.getFabricDetails();
      const details = fabricDetails;

      // Validate root CA format (should look like a certificate)
      expect(details.rootCa).toMatch(/^-----BEGIN CERTIFICATE-----/);
      expect(details.rootCa).toMatch(/-----END CERTIFICATE-----/);

      // Validate category IDs format (should be hex strings)
      expect(details.groupCatIdAdmin).toMatch(/^[0-9A-Fa-f]+$/);
      expect(details.groupCatIdOperate).toMatch(/^[0-9A-Fa-f]+$/);
      expect(details.userCatId).toMatch(/^[0-9A-Fa-f]+$/);

      // Validate Matter user ID format (should be hex string)
      expect(details.matterUserId).toMatch(/^[0-9A-Fa-f]+$/);

      // Validate IPK format (should be hex string)
      expect(details.ipk).toMatch(/^[0-9A-Fa-f]+$/);
    }, 45000);
  });

  describe("Response Validation", () => {
    test("should return valid fabric details structure", async () => {
      const fabric = await createTestFabric();

      const fabricDetails = await fabric.getFabricDetails();

      // Should return valid fabric details
      expect(fabricDetails).toBeDefined();
      expect(typeof fabricDetails).toBe("object");
      const details = fabricDetails as any;
      expect(details.rootCa).toBeDefined();
      expect(details.groupCatIdAdmin).toBeDefined();
      expect(details.groupCatIdOperate).toBeDefined();
      expect(details.matterUserId).toBeDefined();
      expect(details.userCatId).toBeDefined();
      expect(details.ipk).toBeDefined();
    }, 45000);

    test("should return consistent fabric details across multiple fabrics", async () => {
      const fabric1 = await createTestFabric();
      const fabric2 = await createTestFabric();

      const details1 = await fabric1.getFabricDetails();
      const details2 = await fabric2.getFabricDetails();

      // Both should have valid fabric details structure
      expect(details1).toBeDefined();
      expect(details2).toBeDefined();

      const d1 = details1 as any;
      const d2 = details2 as any;

      // Both should have all required properties
      const requiredProps = [
        "rootCa",
        "groupCatIdAdmin",
        "groupCatIdOperate",
        "matterUserId",
        "userCatId",
        "ipk",
      ];

      requiredProps.forEach((prop) => {
        expect(d1).toHaveProperty(prop);
        expect(d2).toHaveProperty(prop);
        expect(d1[prop]).toBeDefined();
        expect(d2[prop]).toBeDefined();
      });

      // Different fabrics should have different details (at least some fields)
      const differentFields = [
        "matterUserId",
        "groupCatIdAdmin",
        "groupCatIdOperate",
      ];
      const hasDifferences = differentFields.some(
        (field) => d1[field] !== d2[field]
      );
      expect(hasDifferences).toBe(true);
    }, 60000);

    test("should preserve fabric details data types correctly", async () => {
      const fabric = await createTestFabric();

      const fabricDetails = await fabric.getFabricDetails();
      const details = fabricDetails;

      // All properties should be strings
      expect(typeof details.rootCa).toBe("string");
      expect(typeof details.groupCatIdAdmin).toBe("string");
      expect(typeof details.groupCatIdOperate).toBe("string");
      expect(typeof details.matterUserId).toBe("string");
      expect(typeof details.userCatId).toBe("string");
      expect(typeof details.ipk).toBe("string");

      // All should be non-empty strings
      expect(details.rootCa.length).toBeGreaterThan(0);
      expect(details.groupCatIdAdmin.length).toBeGreaterThan(0);
      expect(details.groupCatIdOperate.length).toBeGreaterThan(0);
      expect(details.matterUserId.length).toBeGreaterThan(0);
      expect(details.userCatId.length).toBeGreaterThan(0);
      expect(details.ipk.length).toBeGreaterThan(0);
    }, 45000);
  });

  describe("API Integration", () => {
    test("should handle API request parameters correctly", async () => {
      const fabric = await createTestFabric();

      // The method should make API call with correct parameters
      const fabricDetails = await fabric.getFabricDetails();

      // Validate that we got proper response
      expect(fabricDetails).toBeDefined();

      const details = fabricDetails;
      // The API call should have been made with group_id and fabric_details=true
      expect(details.rootCa).toBeDefined();
      expect(details.matterUserId).toBeDefined();
    }, 45000);

    test("should handle concurrent calls to getFabricDetails", async () => {
      const fabric = await createTestFabric();

      // Make concurrent calls
      const promises = Array.from({ length: 5 }, () =>
        fabric.getFabricDetails()
      );
      const results = await Promise.all(promises);

      // All results should be identical
      const firstResult = results[0];
      results.forEach((result) => {
        expect(result).toEqual(firstResult);
      });

      // All results should be valid fabric details
      expect(firstResult).toBeDefined();
      const details = firstResult;
      expect(details.rootCa).toBeDefined();
      expect(details.ipk).toBeDefined();
    }, 45000);

    test("should return consistent fabric details across multiple calls", async () => {
      const fabric = await createTestFabric();

      // Get fabric details
      const initialDetails = await fabric.getFabricDetails();

      // Get fabric details again
      const laterDetails = await fabric.getFabricDetails();

      // Should return equivalent details (but not necessarily the same object reference)
      expect(laterDetails).toEqual(initialDetails);
      const initial = initialDetails;
      const later = laterDetails;
      expect(later.rootCa).toBe(initial.rootCa);
      expect(later.ipk).toBe(initial.ipk);
    }, 45000);
  });

  describe("Matter-Specific Validation", () => {
    test("should return Matter-specific cryptographic materials", async () => {
      const fabric = await createTestFabric();

      const fabricDetails = await fabric.getFabricDetails();
      const details = fabricDetails;

      // Root CA should be a valid certificate format
      expect(details.rootCa).toContain("-----BEGIN CERTIFICATE-----");
      expect(details.rootCa).toContain("-----END CERTIFICATE-----");

      // IPK should be a valid hex string of appropriate length
      expect(details.ipk).toMatch(/^[0-9A-Fa-f]+$/);
      expect(details.ipk.length).toBeGreaterThan(16); // Reasonable minimum for crypto key

      // Matter User ID should be hex format
      expect(details.matterUserId).toMatch(/^[0-9A-Fa-f]+$/);
      expect(details.matterUserId.length).toBeGreaterThan(8); // Reasonable minimum

      // Category IDs should be hex format
      expect(details.groupCatIdAdmin).toMatch(/^[0-9A-Fa-f]+$/);
      expect(details.groupCatIdOperate).toMatch(/^[0-9A-Fa-f]+$/);
      expect(details.userCatId).toMatch(/^[0-9A-Fa-f]+$/);
    }, 45000);

    test("should provide unique identifiers per fabric", async () => {
      const fabric1 = await createTestFabric();
      const fabric2 = await createTestFabric();

      const details1 = await fabric1.getFabricDetails();
      const details2 = await fabric2.getFabricDetails();

      const d1 = details1;
      const d2 = details2;

      // Matter User IDs should be different for different fabrics
      expect(d1.matterUserId).not.toBe(d2.matterUserId);

      // Category IDs might be different (depending on fabric configuration)
      // At least some identifiers should be unique
      const uniqueFields = [
        d1.matterUserId !== d2.matterUserId,
        d1.groupCatIdAdmin !== d2.groupCatIdAdmin,
        d1.groupCatIdOperate !== d2.groupCatIdOperate,
        d1.userCatId !== d2.userCatId,
      ];

      expect(uniqueFields.some((isUnique) => isUnique)).toBe(true);
    }, 60000);
  });

  describe("Edge Cases", () => {
    test("should work with fabrics that have minimal properties", async () => {
      // Create a fabric with minimal properties
      const fabricName = generateUniqueGroupName("minimal");
      const fabric = await esprmUser.createFabric({
        name: fabricName,
        type: "home",
      });
      testFabrics.push(fabric);

      const fabricDetails = await fabric.getFabricDetails();
      const details = fabricDetails;

      // Should still have all required fabric details
      expect(fabricDetails).toBeDefined();
      expect(details.rootCa).toBeDefined();
      expect(details.matterUserId).toBeDefined();
      expect(details.ipk).toBeDefined();
    }, 45000);
  });

  describe("Error Scenarios (Mocked)", () => {
    // Mock the API for error testing since these scenarios are hard to reproduce with real API
    let originalAuthorizeRequest: any;

    beforeEach(() => {
      // Store original method
      originalAuthorizeRequest = (ESPRMAPIManager as any).authorizeRequest;
    });

    afterEach(() => {
      // Restore original method
      (ESPRMAPIManager as any).authorizeRequest = originalAuthorizeRequest;
    });

    test("should throw error when Matter fabric is not found", async () => {
      const fabric = await createTestFabric();

      // Clear cached details to force API call
      fabric.fabricDetails = undefined;

      // Mock API to return empty groups array
      (ESPRMAPIManager as any).authorizeRequest = jest.fn().mockResolvedValue({
        groups: [],
      });

      await expect(fabric.getFabricDetails()).rejects.toThrow(
        "ESPRMMatterFabricError: Matter fabric not found. The specified fabric ID may be invalid or the fabric may have been deleted."
      );
    }, 30000);

    test("should throw error when transformedFabricInfo is null", async () => {
      const fabric = await createTestFabric();

      // Clear cached details to force API call
      fabric.fabricDetails = undefined;

      // Mock API to return null groups
      (ESPRMAPIManager as any).authorizeRequest = jest.fn().mockResolvedValue({
        groups: null,
      });

      await expect(fabric.getFabricDetails()).rejects.toThrow(
        "ESPRMMatterFabricError: Matter fabric not found. The specified fabric ID may be invalid or the fabric may have been deleted."
      );
    }, 30000);
  });
});

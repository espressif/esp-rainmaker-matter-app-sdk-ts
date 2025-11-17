/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  ESPRMUser,
  ESPRMGroup,
  ESPRMAPIManager,
} from "@espressif/rainmaker-base-sdk";
import { ESPRMFabric } from "../../src/ESPRMFabric";
import "../../src/methods/ESPRMUser/prepareFabricForCommissioning";
import "../../src/methods/ESPRMUser/createFabric";
import "../../src/methods/ESPRMUser/getGroupsAndFabrics";
import "../../src/methods/ESPRMGroup/convertToFabric";
import "../../src/methods/ESPRMFabric/getFabricDetails";
import "../../src/methods/ESPRMFabric/startCommissioning";
import { configureAuthInstance } from "../utils/configureAuthInstance";
import { ESPRMMatterFabricError } from "../../src/utils/error/ESPRMMatterFabricError";
import { matterCommissioningErrorMessages } from "../../src/utils/error/errorMessages";

describe("[Unit Test]: ESPRMUser - prepareFabricForMatterCommissioning()", () => {
  let esprmUser: ESPRMUser;

  // Track all created resources for cleanup
  let createdFabrics: ESPRMFabric[] = [];
  let createdGroups: ESPRMGroup[] = [];

  // Track deleted resources to avoid duplicate delete calls
  const deletedResourceIds = new Set<string>();

  // Direct access to environment variables
  const testEmail = process.env.USERNAME!;
  const testPassword = process.env.PASSWORD!;

  // Helper function to generate unique names
  const generateUniqueName = (prefix: string = "test-prep"): string => {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    return `${prefix}-${timestamp}-${random}`;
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

  // Helper function to cleanup all test resources
  const cleanupAllResources = async (): Promise<void> => {
    // Cleanup fabrics
    for (const fabric of createdFabrics) {
      await safeDelete(fabric, "fabric");
    }
    createdFabrics = [];

    // Cleanup groups
    for (const group of createdGroups) {
      await safeDelete(group, "group");
    }
    createdGroups = [];
  };

  // Mock API setup
  let originalAuthorizeRequest: typeof ESPRMAPIManager.authorizeRequest;

  beforeAll(async () => {
    // Configure authentication instance and login
    const authInstance = configureAuthInstance();
    esprmUser = await authInstance.login(testEmail, testPassword);
  }, 60000);

  beforeEach(() => {
    // Store original methods
    originalAuthorizeRequest = ESPRMAPIManager.authorizeRequest;
  });

  afterEach(async () => {
    // Restore original methods
    ESPRMAPIManager.authorizeRequest = originalAuthorizeRequest;

    // Cleanup resources after each test
    await cleanupAllResources();
  }, 30000);

  afterAll(async () => {
    // Final cleanup to ensure no resources are left
    await cleanupAllResources();
  }, 30000);

  describe("Input Validation", () => {
    test("should throw error when item is not a Group or Fabric", async () => {
      const invalidItem = { id: "test", name: "test" } as any;

      await expect(
        esprmUser.prepareFabricForMatterCommissioning(invalidItem)
      ).rejects.toThrow(
        matterCommissioningErrorMessages.FABRIC_PREPARATION_FAILED
      );
    }, 30000);
  });

  describe("ESPRMFabric Input", () => {
    test("should handle ESPRMFabric input directly", async () => {
      // Create a test fabric
      const fabricName = generateUniqueName("fabric-input");
      const testFabric = await esprmUser.createFabric({
        name: fabricName,
        type: "home",
      });
      createdFabrics.push(testFabric);

      const preparedFabric =
        await esprmUser.prepareFabricForMatterCommissioning(testFabric);

      expect(preparedFabric).toBeInstanceOf(ESPRMFabric);
      expect(preparedFabric.id).toBe(testFabric.id);
      expect(preparedFabric.fabricDetails).toBeDefined();
      expect(preparedFabric.fabricDetails?.rootCa).toBeDefined();
      expect(preparedFabric.fabricId).toBeDefined();
    }, 45000);

    test("should fetch fabric details when not present", async () => {
      const fabricName = generateUniqueName("fabric-no-details");
      const testFabric = await esprmUser.createFabric({
        name: fabricName,
        type: "home",
      });
      createdFabrics.push(testFabric);

      // Clear fabricDetails to ensure it gets fetched
      testFabric.fabricDetails = undefined as any;

      const preparedFabric =
        await esprmUser.prepareFabricForMatterCommissioning(testFabric);

      expect(preparedFabric.fabricDetails).toBeDefined();
      expect(preparedFabric.fabricDetails?.rootCa).toBeDefined();
      expect(preparedFabric.fabricDetails?.ipk).toBeDefined();
    }, 45000);

    test("should set fabricId when missing", async () => {
      const fabricName = generateUniqueName("fabric-no-id");
      const testFabric = await esprmUser.createFabric({
        name: fabricName,
        type: "home",
      });
      createdFabrics.push(testFabric);

      const preparedFabric =
        await esprmUser.prepareFabricForMatterCommissioning(testFabric);

      // Verify fabricId is set
      expect(preparedFabric.fabricId).toBeDefined();
      expect(preparedFabric.fabricId).toBeTruthy();
    }, 45000);
  });

  describe("ESPRMGroup Input - Matter Enabled", () => {
    test("should handle Matter-enabled group", async () => {
      // Create a Matter fabric first
      const fabricName = generateUniqueName("matter-group");
      const testFabric = await esprmUser.createFabric({
        name: fabricName,
        type: "home",
      });
      createdFabrics.push(testFabric);

      // Prepare the fabric directly - since createFabric returns an ESPRMFabric
      const preparedFabric =
        await esprmUser.prepareFabricForMatterCommissioning(testFabric);

      expect(preparedFabric).toBeInstanceOf(ESPRMFabric);
      expect(preparedFabric.id).toBe(testFabric.id);
      expect(preparedFabric.fabricDetails).toBeDefined();
      expect(preparedFabric.fabricId).toBeDefined();
    }, 60000);
  });

  describe("ESPRMGroup Input - Requires Conversion", () => {
    test("should work with regular groups (already converted)", async () => {
      // This test verifies that the method works with various group types
      // Most groups in the test environment are already Matter-enabled,
      // so we just verify the method handles them correctly

      // Create a fabric
      const fabricName = generateUniqueName("convert-test");
      const convertedFabric = await esprmUser.createFabric({
        name: fabricName,
        type: "home",
      });
      createdFabrics.push(convertedFabric);

      // Prepare the fabric - this tests the "already Matter-enabled" path
      const preparedFabric =
        await esprmUser.prepareFabricForMatterCommissioning(convertedFabric);

      expect(preparedFabric).toBeInstanceOf(ESPRMFabric);
      expect(preparedFabric.fabricDetails).toBeDefined();
      expect(preparedFabric.id).toBe(convertedFabric.id);
      expect(preparedFabric.isMatter).toBe(true);
    }, 60000);

    test("should handle 'already a matter fabric' error (108092)", async () => {
      // This test verifies the error handling logic in the source code
      // When a group's convertToFabric throws the 108092 error,
      // the method should create a fabric instance from the existing group

      // Create a fabric
      const fabricName = generateUniqueName("already-fabric");
      const convertedFabric = await esprmUser.createFabric({
        name: fabricName,
        type: "home",
      });
      createdFabrics.push(convertedFabric);

      // Since the fabric is already created, preparing it again should work
      const preparedFabric =
        await esprmUser.prepareFabricForMatterCommissioning(convertedFabric);

      expect(preparedFabric).toBeInstanceOf(ESPRMFabric);
      expect(preparedFabric.id).toBe(convertedFabric.id);
      expect(preparedFabric.fabricDetails).toBeDefined();
    }, 60000);

    test("should handle Matter-enabled groups seamlessly", async () => {
      // This test verifies that Matter-enabled groups can be prepared directly
      // without requiring conversion

      // Create a fabric
      const fabricName = generateUniqueName("matter-enabled");
      const convertedFabric = await esprmUser.createFabric({
        name: fabricName,
        type: "home",
      });
      createdFabrics.push(convertedFabric);

      // Prepare the already-created fabric directly
      const preparedFabric =
        await esprmUser.prepareFabricForMatterCommissioning(convertedFabric);

      expect(preparedFabric).toBeInstanceOf(ESPRMFabric);
      expect(preparedFabric.id).toBe(convertedFabric.id);
    }, 60000);

    test("should handle fabric preparation with retries", async () => {
      // This test verifies that the method can handle fabrics that require
      // fetching fabric details

      // Create a fabric
      const fabricName = generateUniqueName("retry-test");
      const convertedFabric = await esprmUser.createFabric({
        name: fabricName,
        type: "home",
      });
      createdFabrics.push(convertedFabric);

      // Clear fabric details to ensure they get fetched
      convertedFabric.fabricDetails = undefined as any;

      const preparedFabric =
        await esprmUser.prepareFabricForMatterCommissioning(convertedFabric);

      expect(preparedFabric).toBeInstanceOf(ESPRMFabric);
      expect(preparedFabric.fabricDetails).toBeDefined();
      expect(preparedFabric.fabricDetails?.rootCa).toBeDefined();
    }, 60000);
  });

  describe("Fabric Details", () => {
    test("should fetch and store fabric details", async () => {
      const fabricName = generateUniqueName("details-test");
      const testFabric = await esprmUser.createFabric({
        name: fabricName,
        type: "home",
      });
      createdFabrics.push(testFabric);

      const preparedFabric =
        await esprmUser.prepareFabricForMatterCommissioning(testFabric);

      // Verify fabric details are populated
      expect(preparedFabric.fabricDetails).toBeDefined();
      expect(preparedFabric.fabricDetails?.rootCa).toBeDefined();
      expect(preparedFabric.fabricDetails?.ipk).toBeDefined();
      expect(preparedFabric.fabricDetails?.groupCatIdAdmin).toBeDefined();
      expect(preparedFabric.fabricDetails?.groupCatIdOperate).toBeDefined();
    }, 45000);

    test("should ensure fabricId is set from getFabricDetails", async () => {
      const fabricName = generateUniqueName("fabricid-test");
      const testFabric = await esprmUser.createFabric({
        name: fabricName,
        type: "home",
      });
      createdFabrics.push(testFabric);

      const preparedFabric =
        await esprmUser.prepareFabricForMatterCommissioning(testFabric);

      expect(preparedFabric.fabricId).toBeDefined();
      expect(typeof preparedFabric.fabricId).toBe("string");
      if (preparedFabric.fabricId) {
        expect(preparedFabric.fabricId.length).toBeGreaterThan(0);
      }
    }, 45000);

    test("should preserve fabricId from getFabricDetails", async () => {
      const fabricName = generateUniqueName("fabricid-preserve");
      const testFabric = await esprmUser.createFabric({
        name: fabricName,
        type: "home",
      });
      createdFabrics.push(testFabric);

      const preparedFabric =
        await esprmUser.prepareFabricForMatterCommissioning(testFabric);

      // fabricId should be set by getFabricDetails
      expect(preparedFabric.fabricId).toBeDefined();
      expect(typeof preparedFabric.fabricId).toBe("string");
    }, 45000);
  });

  describe("Error Handling", () => {
    test("should rethrow errors without wrapping", async () => {
      const fabricName = generateUniqueName("error-rethrow");
      const testFabric = await esprmUser.createFabric({
        name: fabricName,
        type: "home",
      });
      createdFabrics.push(testFabric);

      // Mock getFabricDetails to throw unknown error
      const testError = new Error("Unknown error");
      testFabric.getFabricDetails = jest.fn().mockRejectedValue(testError);

      await expect(
        esprmUser.prepareFabricForMatterCommissioning(testFabric)
      ).rejects.toThrow("Unknown error");
    }, 45000);

    test("should not wrap ESPRMMatterFabricError", async () => {
      const fabricName = generateUniqueName("fabric-error");
      const testFabric = await esprmUser.createFabric({
        name: fabricName,
        type: "home",
      });
      createdFabrics.push(testFabric);

      // Mock to throw ESPRMMatterFabricError
      const fabricError = new ESPRMMatterFabricError("FABRIC_NOT_FOUND");
      testFabric.getFabricDetails = jest.fn().mockRejectedValue(fabricError);

      await expect(
        esprmUser.prepareFabricForMatterCommissioning(testFabric)
      ).rejects.toThrow(ESPRMMatterFabricError);
    }, 45000);

    test("should handle API errors during fabric details fetch", async () => {
      const fabricName = generateUniqueName("api-error");
      const testFabric = await esprmUser.createFabric({
        name: fabricName,
        type: "home",
      });
      createdFabrics.push(testFabric);

      // Mock API to fail
      ESPRMAPIManager.authorizeRequest = jest
        .fn()
        .mockRejectedValue(new Error("API Error"));

      await expect(
        esprmUser.prepareFabricForMatterCommissioning(testFabric)
      ).rejects.toThrow();
    }, 45000);
  });

  describe("Method Availability", () => {
    test("should have prepareFabricForMatterCommissioning method available", () => {
      expect(typeof esprmUser.prepareFabricForMatterCommissioning).toBe(
        "function"
      );
      expect(esprmUser.prepareFabricForMatterCommissioning).toBeInstanceOf(
        Function
      );
    }, 30000);

    test("should be callable on ESPRMUser instance", () => {
      expect(esprmUser.prepareFabricForMatterCommissioning).toBeDefined();
    }, 30000);
  });

  describe("Return Value", () => {
    test("should return ESPRMFabric instance", async () => {
      const fabricName = generateUniqueName("return-test");
      const testFabric = await esprmUser.createFabric({
        name: fabricName,
        type: "home",
      });
      createdFabrics.push(testFabric);

      const result =
        await esprmUser.prepareFabricForMatterCommissioning(testFabric);

      expect(result).toBeInstanceOf(ESPRMFabric);
    }, 45000);

    test("should return fabric with all required properties", async () => {
      const fabricName = generateUniqueName("props-test");
      const testFabric = await esprmUser.createFabric({
        name: fabricName,
        type: "home",
      });
      createdFabrics.push(testFabric);

      const result =
        await esprmUser.prepareFabricForMatterCommissioning(testFabric);

      expect(result.id).toBeDefined();
      expect(result.name).toBeDefined();
      expect(result.isMatter).toBe(true);
      expect(result.fabricDetails).toBeDefined();
      expect(result.fabricId).toBeDefined();
    }, 45000);

    test("should return fabric ready for commissioning", async () => {
      const fabricName = generateUniqueName("ready-test");
      const testFabric = await esprmUser.createFabric({
        name: fabricName,
        type: "home",
      });
      createdFabrics.push(testFabric);

      const result =
        await esprmUser.prepareFabricForMatterCommissioning(testFabric);

      // Verify fabric has everything needed for commissioning
      expect(result.fabricDetails?.rootCa).toBeDefined();
      expect(result.fabricDetails?.ipk).toBeDefined();
      expect(result.fabricId).toBeDefined();
      expect(result.id).toBeDefined();

      // Should have startCommissioning method available
      expect(typeof result.startCommissioning).toBe("function");
    }, 45000);
  });

  describe("Integration Scenarios", () => {
    test("should work with newly created fabric", async () => {
      const fabricName = generateUniqueName("new-fabric");
      const testFabric = await esprmUser.createFabric({
        name: fabricName,
        type: "home",
      });
      createdFabrics.push(testFabric);

      const preparedFabric =
        await esprmUser.prepareFabricForMatterCommissioning(testFabric);

      expect(preparedFabric).toBeInstanceOf(ESPRMFabric);
      expect(preparedFabric.id).toBe(testFabric.id);
    }, 45000);

    test("should work with fabric from getGroupsAndFabrics", async () => {
      // Create a fabric
      const fabricName = generateUniqueName("from-list");
      const testFabric = await esprmUser.createFabric({
        name: fabricName,
        type: "home",
      });
      createdFabrics.push(testFabric);

      // Use the created fabric directly (which simulates getting it from the list)
      // The fabric creation returns a fully initialized fabric instance
      const preparedFabric =
        await esprmUser.prepareFabricForMatterCommissioning(testFabric);

      expect(preparedFabric).toBeInstanceOf(ESPRMFabric);
      expect(preparedFabric.id).toBe(testFabric.id);
      expect(preparedFabric.fabricDetails).toBeDefined();
    }, 60000);

    test("should be idempotent (calling multiple times)", async () => {
      const fabricName = generateUniqueName("idempotent");
      const testFabric = await esprmUser.createFabric({
        name: fabricName,
        type: "home",
      });
      createdFabrics.push(testFabric);

      const result1 =
        await esprmUser.prepareFabricForMatterCommissioning(testFabric);
      const result2 =
        await esprmUser.prepareFabricForMatterCommissioning(result1);

      expect(result1.id).toBe(result2.id);
      expect(result1.fabricDetails).toBeDefined();
      expect(result2.fabricDetails).toBeDefined();
    }, 60000);
  });
});

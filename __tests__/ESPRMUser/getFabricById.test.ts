/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMAPIManager, ESPRMUser } from "@espressif/rainmaker-base-sdk";
import { ESPRMFabric } from "../../src/ESPRMFabric";
import "../../src/methods/ESPRMUser/GetFabricById";
import "../../src/methods/ESPRMUser/CreateFabric";
import { configureAuthInstance } from "../utils/configureAuthInstance";
import { describeIntegration } from "../utils/integrationTest";

describeIntegration("[Unit Test]: ESPRMUser - getFabricById()", () => {
  let esprmUser: ESPRMUser;
  let testFabrics: ESPRMFabric[] = [];
  const deletedResourceIds = new Set<string>();

  const testEmail = process.env.USERNAME!;
  const testPassword = process.env.PASSWORD!;

  const generateUniqueGroupName = (prefix: string): string => {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    return `${prefix}-${timestamp}-${random}`;
  };

  const safeDelete = async (resource: { id?: string; delete?: () => Promise<unknown> }) => {
    if (!resource?.id || deletedResourceIds.has(resource.id)) {
      return;
    }
    try {
      await resource.delete?.();
      deletedResourceIds.add(resource.id);
    } catch (error: unknown) {
      const err = error as { errorCode?: number; description?: string };
      if (
        err?.errorCode === 108023 ||
        (typeof err?.description === "string" &&
          err.description.toLowerCase().includes("does not exist"))
      ) {
        deletedResourceIds.add(resource.id);
      }
    }
  };

  beforeAll(async () => {
    const authInstance = configureAuthInstance();
    esprmUser = await authInstance.login(testEmail, testPassword);
  }, 60000);

  afterEach(async () => {
    for (const fabric of testFabrics) {
      await safeDelete(fabric);
    }
    testFabrics = [];
  }, 120000);

  test("should return the Matter fabric matching the group ID", async () => {
    const fabric = await esprmUser.createFabric({
      name: generateUniqueGroupName("get-fabric-by-id"),
      description: "Test fabric for getFabricById",
    });
    testFabrics.push(fabric);

    const fetched = await esprmUser.getFabricById(fabric.id);

    expect(fetched).toBeInstanceOf(ESPRMFabric);
    expect(fetched.id).toBe(fabric.id);
    expect(fetched.name).toBe(fabric.name);
    expect(fetched.isMatter).toBe(true);
  }, 60000);

  test("should include fabric details when requested", async () => {
    const fabric = await esprmUser.createFabric({
      name: generateUniqueGroupName("get-fabric-by-id-details"),
    });
    testFabrics.push(fabric);

    const fetched = await esprmUser.getFabricById(fabric.id, {
      withFabricDetails: true,
    });

    expect(fetched.fabricDetails).toBeDefined();
    expect(fetched.fabricDetails?.rootCa).toBeDefined();
  }, 60000);

  test("should throw when group ID is empty", async () => {
    await expect(esprmUser.getFabricById("")).rejects.toThrow(
      "ESPRMMatterValidationError: Group ID is required and cannot be empty."
    );
  });

  describe("error handling", () => {
    let originalAuthorizeRequest: typeof ESPRMAPIManager.authorizeRequest;

    beforeEach(() => {
      originalAuthorizeRequest = ESPRMAPIManager.authorizeRequest;
    });

    afterEach(() => {
      ESPRMAPIManager.authorizeRequest = originalAuthorizeRequest;
    });

    test("should throw when Matter fabric is not found", async () => {
      ESPRMAPIManager.authorizeRequest = jest.fn().mockResolvedValue({
        groups: [],
      });

      await expect(
        esprmUser.getFabricById("non-existent-fabric-group-id")
      ).rejects.toThrow(
        "ESPRMMatterFabricError: Matter fabric not found. The specified fabric ID may be invalid or the fabric may have been deleted."
      );
    });

    test("should throw when API returns no groups", async () => {
      ESPRMAPIManager.authorizeRequest = jest.fn().mockResolvedValue({
        groups: [],
      });

      await expect(esprmUser.getFabricById("some-id")).rejects.toThrow(
        "ESPRMMatterFabricError: Matter fabric not found."
      );
    });

    test("should throw when group is not a Matter fabric", async () => {
      ESPRMAPIManager.authorizeRequest = jest.fn().mockResolvedValue({
        groups: [{ group_id: "regular-group", is_matter: false }],
      });

      await expect(esprmUser.getFabricById("regular-group")).rejects.toThrow(
        "ESPRMMatterFabricError: Matter fabric not found."
      );
    });
  });
});

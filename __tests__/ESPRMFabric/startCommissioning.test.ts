/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMUser, ESPRMAPIManager } from "@espressif/rainmaker-base-sdk";
import { ESPRMFabric } from "../../src/ESPRMFabric";
import { ESPRMMatterBase } from "../../src/ESPRMMatterBase";
import "../../src/methods/ESPRMFabric/StartCommissioning";
import "../../src/methods/ESPRMFabric/IssueNodeNoC";
import "../../src/methods/ESPRMFabric/GetFabricDetails";
import "../../src/methods/ESPRMUser/CreateFabric";
import "../../src/methods/ESPRMGroup/ConvertToFabric";
import "../../src/methods/ESPRMMatterCommissioningRequest/ConfirmMatterNodeCommissioning";
import { configureAuthInstance } from "../utils/configureAuthInstance";
import {
  ESPMatterCommissioningAdaptorInterface,
  ESPCommissioningResponse,
  ESPCommissioningResponseStatus,
} from "../../src/types/io/input";
import { matterValidationErrorMessages } from "../../src/utils/error/errorMessages";
import { describeIntegration } from "../utils/integrationTest";

describeIntegration("[Unit Test]: ESPRMFabric - startCommissioning()", () => {
  let esprmUser: ESPRMUser;

  // Track all created resources for cleanup
  let createdFabrics: ESPRMFabric[] = [];

  // Track deleted resources to avoid duplicate delete calls
  const deletedResourceIds = new Set<string>();

  // Direct access to environment variables
  const testEmail = process.env.USERNAME!;
  const testPassword = process.env.PASSWORD!;

  // Mock QR code data
  const mockQRCode = "MT:Y.K90SO527JA0648G00";
  const mockCSR = "mock-csr-data-base64";
  const mockDeviceId = "device-123";
  const mockRainmakerNodeId = "rm-node-456";
  const mockMatterNodeId = "matter-node-789";
  const mockChallengeResponse = "signed-challenge-response";
  const mockRequestId = "request-123";

  // Helper function to generate unique fabric names
  const generateUniqueName = (
    prefix: string = "test-commissioning"
  ): string => {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    return `${prefix}-${timestamp}-${random}`;
  };

  // Helper function to create a test Matter fabric
  const createTestFabric = async (): Promise<ESPRMFabric> => {
    const fabricName = generateUniqueName();
    const fabric = await esprmUser.createFabric({
      name: fabricName,
      description: "Test fabric for startCommissioning testing",
      type: "home",
    });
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

  // Helper function to cleanup all test resources
  const cleanupAllResources = async (): Promise<void> => {
    for (const fabric of createdFabrics) {
      await safeDelete(fabric, "fabric");
    }
    createdFabrics = [];
  };

  // Mock API setup
  let originalAuthorizeRequest: typeof ESPRMAPIManager.authorizeRequest;
  let originalAdapter: ESPMatterCommissioningAdaptorInterface;

  beforeAll(async () => {
    // Configure authentication instance and login
    const authInstance = configureAuthInstance();
    esprmUser = await authInstance.login(testEmail, testPassword);
  }, 60000);

  beforeEach(() => {
    // Store original methods
    originalAuthorizeRequest = ESPRMAPIManager.authorizeRequest;
    originalAdapter = ESPRMMatterBase.ESPMatterCommissioningAdaptor;
  });

  afterEach(async () => {
    // Restore original methods
    ESPRMAPIManager.authorizeRequest = originalAuthorizeRequest;
    ESPRMMatterBase.ESPMatterCommissioningAdaptor = (originalAdapter);

    // Cleanup test resources after each test
    await cleanupAllResources();
  }, 30000);

  afterAll(async () => {
    // Final cleanup to ensure no resources are left
    await cleanupAllResources();
  }, 30000);

  describe("Input Validation", () => {
    test("should throw error when onboarding payload is empty", async () => {
      const testFabric = await createTestFabric();

      const onProgress = jest.fn();

      await expect(
        testFabric.startCommissioning("", onProgress)
      ).rejects.toThrow("QR data is required and cannot be empty");
    }, 30000);

    test("should throw error when onboarding payload is whitespace", async () => {
      const testFabric = await createTestFabric();

      const onProgress = jest.fn();

      await expect(
        testFabric.startCommissioning("   \t\n  ", onProgress)
      ).rejects.toThrow("QR data is required and cannot be empty");
    }, 30000);

    test("should throw error when adapter is not configured", async () => {
      const testFabric = await createTestFabric();

      // Remove adapter
      ESPRMMatterBase.ESPMatterCommissioningAdaptor = (undefined as any);

      const onProgress = jest.fn();

      await expect(
        testFabric.startCommissioning(mockQRCode, onProgress)
      ).rejects.toThrow(matterValidationErrorMessages.MISSING_MATTER_COMMISSIONING_ADAPTOR);
    }, 30000);

    test("should throw error when adapter is null", async () => {
      const testFabric = await createTestFabric();

      ESPRMMatterBase.ESPMatterCommissioningAdaptor = (null as any);

      const onProgress = jest.fn();

      await expect(
        testFabric.startCommissioning(mockQRCode, onProgress)
      ).rejects.toThrow(matterValidationErrorMessages.MISSING_MATTER_COMMISSIONING_ADAPTOR);
    }, 30000);
  });

  describe("Basic Functionality", () => {
    test("should call adapter startEcosystemCommissioning with correct parameters", async () => {
      const testFabric = await createTestFabric();

      const mockCleanupFn = jest.fn();
      const mockAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn(),
        startEcosystemCommissioning: jest.fn().mockResolvedValue(mockCleanupFn),
        postMessage: jest.fn(),
      };

      ESPRMMatterBase.ESPMatterCommissioningAdaptor = (mockAdapter);

      const onProgress = jest.fn();

      const cleanupFn = await testFabric.startCommissioning(
        mockQRCode,
        onProgress
      );

      // Verify adapter was called
      expect(mockAdapter.startEcosystemCommissioning).toHaveBeenCalledTimes(1);
      expect(mockAdapter.startEcosystemCommissioning).toHaveBeenCalledWith(
        mockQRCode,
        testFabric,
        expect.any(Function)
      );

      // Verify cleanup function is returned
      expect(cleanupFn).toBe(mockCleanupFn);
    }, 30000);

    test("should call onProgress callback with starting message", async () => {
      const testFabric = await createTestFabric();

      const mockAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn(),
        startEcosystemCommissioning: jest.fn().mockResolvedValue(jest.fn()),
        postMessage: jest.fn(),
      };

      ESPRMMatterBase.ESPMatterCommissioningAdaptor = (mockAdapter);

      const onProgress = jest.fn();

      await testFabric.startCommissioning(mockQRCode, onProgress);

      // Verify onProgress was called with starting message
      expect(onProgress).toHaveBeenCalledWith({
        status: ESPCommissioningResponseStatus.ON_PROGRESS,
        description: expect.stringContaining("Starting"),
      });
    }, 30000);

    test("should return cleanup function from adapter", async () => {
      const testFabric = await createTestFabric();

      const mockCleanupFn = jest.fn();
      const mockAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn(),
        startEcosystemCommissioning: jest.fn().mockResolvedValue(mockCleanupFn),
        postMessage: jest.fn(),
      };

      ESPRMMatterBase.ESPMatterCommissioningAdaptor = (mockAdapter);

      const onProgress = jest.fn();

      const cleanupFn = await testFabric.startCommissioning(
        mockQRCode,
        onProgress
      );

      expect(typeof cleanupFn).toBe("function");
      expect(cleanupFn).toBe(mockCleanupFn);
    }, 30000);
  });

  describe("Event Handling - NOC_REQUEST", () => {
    test("should handle NOC_REQUEST event correctly", async () => {
      const testFabric = await createTestFabric();

      let capturedEventHandler: any;
      const mockAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn(),
        startEcosystemCommissioning: jest
          .fn()
          .mockImplementation((_payload, _fabric, eventHandler) => {
            capturedEventHandler = eventHandler;
            return Promise.resolve(jest.fn());
          }),
        postMessage: jest.fn().mockResolvedValue(undefined),
      };

      ESPRMMatterBase.ESPMatterCommissioningAdaptor = (mockAdapter);

      // Mock API responses
      ESPRMAPIManager.authorizeRequest = jest.fn().mockResolvedValue({
        status: "success",
        request_id: mockRequestId,
        certificates: [
          {
            node_noc: "mock-node-noc",
            matter_node_id: mockMatterNodeId,
          },
        ],
      });

      // Mock getFabricDetails
      testFabric.fabricDetails = {
        rootCa: "mock-root-ca",
        ipk: "mock-ipk",
        groupCatIdAdmin: "admin-cat-id",
        groupCatIdOperate: "operate-cat-id",
        matterUserId: "user-id",
        userCatId: "user-cat-id",
      };

      const onProgress = jest.fn();

      await testFabric.startCommissioning(mockQRCode, onProgress);

      // Simulate NOC_REQUEST event
      expect(capturedEventHandler).toBeDefined();
      await capturedEventHandler("NODE_NOC_REQUEST", {
        requestData: {
          csr: mockCSR,
          deviceId: mockDeviceId,
        },
      });

      // Verify progress callback was called for NOC request
      expect(onProgress).toHaveBeenCalledWith(
        expect.objectContaining({
          status: ESPCommissioningResponseStatus.ON_PROGRESS,
          description: expect.stringContaining("NOC"),
        })
      );

      // Verify API was called to issue NOC
      expect(ESPRMAPIManager.authorizeRequest).toHaveBeenCalled();

      // Verify postMessage was called to send NOC response
      expect(mockAdapter.postMessage).toHaveBeenCalledWith({
        type: "ISSUE_NODE_NOC_RESPONSE",
        data: {
          deviceId: mockDeviceId,
          ipk: "mock-ipk",
          matterNodeId: mockMatterNodeId,
          operationalCert: "mock-node-noc",
          requestId: mockRequestId,
          rootCert: "mock-root-ca",
          status: "success",
          vendorId: undefined,
        },
      });
    }, 30000);

    test("should send failure response when NOC request fails", async () => {
      const testFabric = await createTestFabric();

      let capturedEventHandler: any;
      const mockAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn(),
        startEcosystemCommissioning: jest
          .fn()
          .mockImplementation((_payload, _fabric, eventHandler) => {
            capturedEventHandler = eventHandler;
            return Promise.resolve(jest.fn());
          }),
        postMessage: jest.fn().mockResolvedValue(undefined),
      };

      ESPRMMatterBase.ESPMatterCommissioningAdaptor = (mockAdapter);

      // Mock API to fail for NOC issuance
      ESPRMAPIManager.authorizeRequest = jest
        .fn()
        .mockRejectedValue({
          description: "Invalid csr type",
          errorCode: 108107,
          status: "failure",
        });

      const onProgress = jest.fn();

      await testFabric.startCommissioning(mockQRCode, onProgress);

      // Simulate NOC_REQUEST that will fail
      await expect(
        capturedEventHandler("NODE_NOC_REQUEST", {
          requestData: {
            csr: mockCSR,
            deviceId: mockDeviceId,
          },
        })
      ).rejects.toBeDefined();

      // Verify failure response was sent via postMessage
      expect(mockAdapter.postMessage).toHaveBeenCalledWith({
        type: "ISSUE_NODE_NOC_RESPONSE",
        data: expect.objectContaining({
          status: "failed",
          deviceId: mockDeviceId,
          errorMessage: expect.any(String),
        }),
      });
    }, 30000);

    test("should use fabric details when available during NOC_REQUEST", async () => {
      const testFabric = await createTestFabric();

      // Set fabric details manually for testing
      testFabric.fabricDetails = {
        rootCa: "test-root-ca",
        ipk: "test-ipk",
        groupCatIdAdmin: "admin-cat-id",
        groupCatIdOperate: "operate-cat-id",
        matterUserId: "user-id",
        userCatId: "user-cat-id",
      };

      let capturedEventHandler: any;
      const mockAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn(),
        startEcosystemCommissioning: jest
          .fn()
          .mockImplementation((_payload, _fabric, eventHandler) => {
            capturedEventHandler = eventHandler;
            return Promise.resolve(jest.fn());
          }),
        postMessage: jest.fn().mockResolvedValue(undefined),
      };

      ESPRMMatterBase.ESPMatterCommissioningAdaptor = (mockAdapter);

      // Mock API responses for NOC issuance
      ESPRMAPIManager.authorizeRequest = jest.fn().mockResolvedValue({
        status: "success",
        request_id: mockRequestId,
        certificates: [
          {
            node_noc: "mock-noc",
            matter_node_id: mockMatterNodeId,
          },
        ],
      });

      const onProgress = jest.fn();

      await testFabric.startCommissioning(mockQRCode, onProgress);

      // Simulate NOC_REQUEST
      await capturedEventHandler("NODE_NOC_REQUEST", {
        requestData: {
          csr: mockCSR,
          deviceId: mockDeviceId,
        },
      });

      // Verify API was called for NOC issuance
      expect(ESPRMAPIManager.authorizeRequest).toHaveBeenCalled();

      // Verify postMessage was called with fabric details
      expect(mockAdapter.postMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "ISSUE_NODE_NOC_RESPONSE",
          data: expect.objectContaining({
            rootCert: testFabric.fabricDetails?.rootCa,
            ipk: testFabric.fabricDetails?.ipk,
          }),
        })
      );
    }, 30000);
  });

  describe("Event Handling - CONFIRM_REQUEST", () => {
    test("should handle CONFIRM_REQUEST event correctly", async () => {
      const testFabric = await createTestFabric();

      let capturedEventHandler: any;
      const mockAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn(),
        startEcosystemCommissioning: jest
          .fn()
          .mockImplementation((_payload, _fabric, eventHandler) => {
            capturedEventHandler = eventHandler;
            return Promise.resolve(jest.fn());
          }),
        postMessage: jest.fn().mockResolvedValue(undefined),
      };

      ESPRMMatterBase.ESPMatterCommissioningAdaptor = (mockAdapter);

      // Mock API responses
      ESPRMAPIManager.authorizeRequest = jest.fn().mockResolvedValue({
        status: "success",
        request_id: mockRequestId,
        certificates: [
          {
            node_noc: "mock-noc",
            matter_node_id: mockMatterNodeId,
          },
        ],
      });

      testFabric.fabricDetails = {
        rootCa: "mock-root-ca",
        ipk: "mock-ipk",
        groupCatIdAdmin: "admin-cat-id",
        groupCatIdOperate: "operate-cat-id",
        matterUserId: "user-id",
        userCatId: "user-cat-id",
      };

      const onProgress = jest.fn();

      await testFabric.startCommissioning(mockQRCode, onProgress);

      // First, handle NOC_REQUEST to store commissioning request
      await capturedEventHandler("NODE_NOC_REQUEST", {
        requestData: {
          csr: mockCSR,
          deviceId: mockDeviceId,
        },
      });

      // Reset mock
      onProgress.mockClear();

      // Now handle CONFIRM_REQUEST
      await capturedEventHandler("COMMISSIONING_CONFIRMATION_REQUEST", {
        requestData: {
          rainmakerNodeId: mockRainmakerNodeId,
          matterNodeId: mockMatterNodeId,
          challengeResponse: mockChallengeResponse,
          challenge: mockChallengeResponse,
          deviceId: mockDeviceId,
          requestId: mockRequestId,
        },
      });

      // Verify progress callbacks
      expect(onProgress).toHaveBeenCalledWith(
        expect.objectContaining({
          status: ESPCommissioningResponseStatus.ON_PROGRESS,
          description: expect.stringContaining("Confirming"),
        })
      );

      expect(onProgress).toHaveBeenCalledWith(
        expect.objectContaining({
          status: ESPCommissioningResponseStatus.SUCCESS,
          description: expect.stringContaining("confirmed"),
        })
      );

      // Verify postMessage was called with confirmation response
      expect(mockAdapter.postMessage).toHaveBeenCalledWith({
        type: "COMMISSIONING_CONFIRMATION_RESPONSE",
        data: expect.objectContaining({
          status: "success",
          isRainmakerNode: true,
          rainmakerNodeId: mockRainmakerNodeId,
          matterNodeId: mockMatterNodeId,
          requestId: mockRequestId,
          deviceId: mockDeviceId,
        }),
      });
    }, 45000);

    test("should send failure response when no commissioning request stored for confirmation", async () => {
      const testFabric = await createTestFabric();

      let capturedEventHandler: any;
      const mockAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn(),
        startEcosystemCommissioning: jest
          .fn()
          .mockImplementation((_payload, _fabric, eventHandler) => {
            capturedEventHandler = eventHandler;
            return Promise.resolve(jest.fn());
          }),
        postMessage: jest.fn().mockResolvedValue(undefined),
      };

      ESPRMMatterBase.ESPMatterCommissioningAdaptor = (mockAdapter);

      // Mock API to fail - simulates request not found
      ESPRMAPIManager.authorizeRequest = jest
        .fn()
        .mockRejectedValue(new Error("Request id does not exist"));

      const onProgress = jest.fn();

      await testFabric.startCommissioning(mockQRCode, onProgress);

      // Try to handle CONFIRM_REQUEST without NOC_REQUEST first
      // The error is handled internally by handleConfirmRequest and doesn't propagate
      await capturedEventHandler("COMMISSIONING_CONFIRMATION_REQUEST", {
        requestData: {
          rainmakerNodeId: mockRainmakerNodeId,
          matterNodeId: mockMatterNodeId,
          challengeResponse: mockChallengeResponse,
          deviceId: mockDeviceId,
          requestId: mockRequestId,
        },
      });

      // Verify failure response was sent
      expect(mockAdapter.postMessage).toHaveBeenCalledWith({
        type: "COMMISSIONING_CONFIRMATION_RESPONSE",
        data: expect.objectContaining({
          status: "failed",
          isRainmakerNode: true,
          errorMessage: expect.stringContaining("Request id does not exist"),
        }),
      });
    }, 30000);

    test("should send failure response when confirmation fails", async () => {
      const testFabric = await createTestFabric();

      let capturedEventHandler: any;
      const mockAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn(),
        startEcosystemCommissioning: jest
          .fn()
          .mockImplementation((_payload, _fabric, eventHandler) => {
            capturedEventHandler = eventHandler;
            return Promise.resolve(jest.fn());
          }),
        postMessage: jest.fn().mockResolvedValue(undefined),
      };

      ESPRMMatterBase.ESPMatterCommissioningAdaptor = (mockAdapter);

      // Mock API to fail on confirmation
      let callCount = 0;
      ESPRMAPIManager.authorizeRequest = jest.fn().mockImplementation(() => {
        callCount++;
        if (callCount === 1) {
          return Promise.resolve({
            status: "success",
            request_id: mockRequestId,
            certificates: [
              {
                node_noc: "mock-noc",
                matter_node_id: mockMatterNodeId,
              },
            ],
          });
        } else {
          return Promise.reject(new Error("Confirmation failed"));
        }
      });

      testFabric.fabricDetails = {
        rootCa: "mock-root-ca",
        ipk: "mock-ipk",
        groupCatIdAdmin: "admin-cat-id",
        groupCatIdOperate: "operate-cat-id",
        matterUserId: "user-id",
        userCatId: "user-cat-id",
      };

      const onProgress = jest.fn();

      await testFabric.startCommissioning(mockQRCode, onProgress);

      // Handle NOC_REQUEST
      await capturedEventHandler("NODE_NOC_REQUEST", {
        requestData: {
          csr: mockCSR,
          deviceId: mockDeviceId,
        },
      });

      // Handle CONFIRM_REQUEST (should fail)
      // The error is handled internally by handleConfirmRequest and doesn't propagate
      await capturedEventHandler("COMMISSIONING_CONFIRMATION_REQUEST", {
        requestData: {
          rainmakerNodeId: mockRainmakerNodeId,
          matterNodeId: mockMatterNodeId,
          challengeResponse: mockChallengeResponse,
          deviceId: mockDeviceId,
          requestId: mockRequestId,
        },
      });

      // Verify failure response was sent
      expect(mockAdapter.postMessage).toHaveBeenCalledWith({
        type: "COMMISSIONING_CONFIRMATION_RESPONSE",
        data: expect.objectContaining({
          status: "failed",
          errorMessage: expect.stringContaining("Confirmation failed"),
          isRainmakerNode: true,
        }),
      });
    }, 45000);
  });

  describe("Event Handling - Unknown Events", () => {
    test("should throw error for unknown event types", async () => {
      const testFabric = await createTestFabric();

      let capturedEventHandler: any;
      const mockAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn(),
        startEcosystemCommissioning: jest
          .fn()
          .mockImplementation((_payload, _fabric, eventHandler) => {
            capturedEventHandler = eventHandler;
            return Promise.resolve(jest.fn());
          }),
        postMessage: jest.fn(),
      };

      ESPRMMatterBase.ESPMatterCommissioningAdaptor = (mockAdapter);

      const onProgress = jest.fn();

      await testFabric.startCommissioning(mockQRCode, onProgress);

      // Simulate unknown event - should throw error
      await expect(
        capturedEventHandler("UNKNOWN_EVENT", { data: "test" })
      ).rejects.toThrow(matterValidationErrorMessages.UNSUPPORTED_EVENT_TYPE);
    }, 30000);

    test("should handle event handler errors gracefully", async () => {
      const testFabric = await createTestFabric();

      let capturedEventHandler: any;
      const mockAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn(),
        startEcosystemCommissioning: jest
          .fn()
          .mockImplementation((_payload, _fabric, eventHandler) => {
            capturedEventHandler = eventHandler;
            return Promise.resolve(jest.fn());
          }),
        postMessage: jest.fn(),
      };

      ESPRMMatterBase.ESPMatterCommissioningAdaptor = (mockAdapter);

      // Mock API to throw error
      ESPRMAPIManager.authorizeRequest = jest
        .fn()
        .mockRejectedValue(new Error("API Error"));

      const onProgress = jest.fn();

      await testFabric.startCommissioning(mockQRCode, onProgress);

      // Simulate NOC_REQUEST that will fail - should throw error
      await expect(
        capturedEventHandler("NODE_NOC_REQUEST", {
          requestData: {
            csr: mockCSR,
            deviceId: mockDeviceId,
          },
        })
      ).rejects.toThrow("API Error");
    }, 30000);
  });

  describe("Method Availability", () => {
    test("should have startCommissioning method available", async () => {
      const testFabric = await createTestFabric();

      expect(typeof testFabric.startCommissioning).toBe("function");
      expect(testFabric.startCommissioning).toBeInstanceOf(Function);
    }, 30000);

    test("should be callable on newly created fabric", async () => {
      const testFabric = await createTestFabric();

      expect(typeof testFabric.startCommissioning).toBe("function");
    }, 30000);
  });

  describe("QR Code Format Support", () => {
    test("should accept standard Matter QR code format", async () => {
      const testFabric = await createTestFabric();

      const mockAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn(),
        startEcosystemCommissioning: jest.fn().mockResolvedValue(jest.fn()),
        postMessage: jest.fn(),
      };

      ESPRMMatterBase.ESPMatterCommissioningAdaptor = (mockAdapter);

      const onProgress = jest.fn();
      const standardQR = "MT:Y.K90SO527JA0648G00";

      await testFabric.startCommissioning(standardQR, onProgress);

      expect(mockAdapter.startEcosystemCommissioning).toHaveBeenCalledWith(
        standardQR,
        expect.anything(),
        expect.anything()
      );
    }, 30000);

    test("should accept manual pairing code format", async () => {
      const testFabric = await createTestFabric();

      const mockAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn(),
        startEcosystemCommissioning: jest.fn().mockResolvedValue(jest.fn()),
        postMessage: jest.fn(),
      };

      ESPRMMatterBase.ESPMatterCommissioningAdaptor = (mockAdapter);

      const onProgress = jest.fn();
      const manualCode = "34970112332";

      await testFabric.startCommissioning(manualCode, onProgress);

      expect(mockAdapter.startEcosystemCommissioning).toHaveBeenCalledWith(
        manualCode,
        expect.anything(),
        expect.anything()
      );
    }, 30000);
  });

  describe("Integration Test - Full Flow", () => {
    test("should handle complete commissioning flow", async () => {
      const testFabric = await createTestFabric();

      let capturedEventHandler: any;
      const mockAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn(),
        startEcosystemCommissioning: jest
          .fn()
          .mockImplementation((_payload, _fabric, eventHandler) => {
            capturedEventHandler = eventHandler;
            return Promise.resolve(jest.fn());
          }),
        postMessage: jest.fn().mockResolvedValue(undefined),
      };

      ESPRMMatterBase.ESPMatterCommissioningAdaptor = (mockAdapter);

      // Mock all API calls
      ESPRMAPIManager.authorizeRequest = jest.fn().mockResolvedValue({
        status: "success",
        request_id: mockRequestId,
        certificates: [
          {
            node_noc: "complete-noc",
            matter_node_id: mockMatterNodeId,
          },
        ],
      });

      testFabric.fabricDetails = {
        rootCa: "complete-root-ca",
        ipk: "complete-ipk",
        groupCatIdAdmin: "admin-cat-id",
        groupCatIdOperate: "operate-cat-id",
        matterUserId: "user-id",
        userCatId: "user-cat-id",
      };

      const progressCallbacks: ESPCommissioningResponse[] = [];
      const onProgress = jest.fn((progress: ESPCommissioningResponse) => {
        progressCallbacks.push(progress);
      });

      // Start commissioning
      const cleanupFn = await testFabric.startCommissioning(
        mockQRCode,
        onProgress
      );

      // Simulate NOC_REQUEST
      await capturedEventHandler("NODE_NOC_REQUEST", {
        requestData: {
          csr: mockCSR,
          deviceId: mockDeviceId,
        },
      });

      // Simulate CONFIRM_REQUEST
      await capturedEventHandler("COMMISSIONING_CONFIRMATION_REQUEST", {
        requestData: {
          rainmakerNodeId: mockRainmakerNodeId,
          matterNodeId: mockMatterNodeId,
          challengeResponse: mockChallengeResponse,
          challenge: mockChallengeResponse,
          deviceId: mockDeviceId,
          requestId: mockRequestId,
        },
      });

      // Verify cleanup function
      expect(typeof cleanupFn).toBe("function");

      // Verify progress callbacks were called in order
      expect(progressCallbacks).toHaveLength(4);
      expect(progressCallbacks[0].description).toContain("Starting");
      expect(progressCallbacks[1].description).toContain("NOC");
      expect(progressCallbacks[2].description).toContain("Confirming");
      expect(progressCallbacks[3].status).toBe(
        ESPCommissioningResponseStatus.SUCCESS
      );

      // Verify postMessage calls (at least 2)
      expect(mockAdapter.postMessage).toHaveBeenCalled();

      // Verify ISSUE_NODE_NOC_RESPONSE was sent
      expect(mockAdapter.postMessage).toHaveBeenCalledWith({
        type: "ISSUE_NODE_NOC_RESPONSE",
        data: {
          deviceId: mockDeviceId,
          ipk: "complete-ipk",
          matterNodeId: mockMatterNodeId,
          operationalCert: "complete-noc",
          requestId: mockRequestId,
          rootCert: "complete-root-ca",
          status: "success",
          vendorId: undefined,
        },
      });

      // Verify CONFIRM_RESPONSE was sent
      expect(mockAdapter.postMessage).toHaveBeenCalledWith({
        type: "COMMISSIONING_CONFIRMATION_RESPONSE",
        data: {
          description: "Node confirmed successfully",
          deviceId: mockDeviceId,
          isRainmakerNode: true,
          matterNodeId: mockMatterNodeId,
          rainmakerNodeId: mockRainmakerNodeId,
          requestId: mockRequestId,
          status: "success",
        },
      });
    }, 45000);
  });
});

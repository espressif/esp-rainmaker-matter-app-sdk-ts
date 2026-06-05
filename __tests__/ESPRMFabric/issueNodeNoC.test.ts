/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMUser, ESPRMAPIManager } from "@espressif/rainmaker-base-sdk";
import { ESPRMFabric } from "../../src/ESPRMFabric";
import { ESPRMMatterCommissioningRequest } from "../../src/ESPRMMatterCommissioningRequest";
import { ESPRMMatterBase } from "../../src/ESPRMMatterBase";
import { ESPMatterCommissioningAdaptorInterface } from "../../src/types/io/input";
import "../../src/methods/ESPRMFabric/IssueNodeNoC";
import "../../src/methods/ESPRMFabric/GetFabricDetails";
import "../../src/methods/ESPRMUser/CreateFabric";
import "../../src/methods/ESPRMGroup/ConvertToFabric";
import "../../src/methods/ESPRMMatterCommissioningRequest/ConfirmMatterNodeCommissioning";
import { configureAuthInstance } from "../utils/configureAuthInstance";
import { matterValidationErrorMessages } from "../../src/utils/error/errorMessages";
import { describeIntegration } from "../utils/integrationTest";

describeIntegration("[Unit Test]: ESPRMFabric - issueNodeNoC() with Mocked API", () => {
  let esprmUser: ESPRMUser;
  let testFabric: ESPRMFabric;

  // Track all created resources for cleanup
  let createdFabrics: ESPRMFabric[] = [];
  let createdGroups: any[] = [];

  // Track deleted resources to avoid duplicate delete calls
  const deletedResourceIds = new Set<string>();

  // Direct access to environment variables (loaded by jest.setup.ts)
  const testEmail = process.env.USERNAME!;
  const testPassword = process.env.PASSWORD!;

  // Mock CSR for testing (base64-encoded sample for Matter device)
  const mockDeviceCSR =
    "LS0tLS1CRUdJTiBDRVJUSUZJQ0FURSBSRVFVRVNULS0tLS0KTUlJQ2FqQ0NBVklDQVFBd0dqRVlNQllHQTFVRUF3d1BUV0YwZEdWeVJHVjJhV05sUTBFeGdnRWlNQTBHQ1NxRwpTSWIzRFFFQkFRVUFBNElCRHdBd2dnRUtBb0lCQVFEVm1abVptWm1abVptWm1abVptWm1abVptWm1abVptWm1abQpabVptWm1abVptWm1abVptWm1abVptWm1abVptWm1abVptWm1abVptWm1abVptWm1abVptWm1abVptWm1abVptWm1abQpabVptWm1abVptWm1abVptWm1abVptWm1abVptWm1abVptWm1abVptWm1abVptWm1abVptWm1abVptWm1abVptWm1abQpabVptWm1abVptWm1abVptWm1abVptWm1abVptWm1abVptWm1abVptWm1abVptWm1abVptWm1abVptWm1abVptWm1abAotLS0tLUVORCBDRVJUSUZJQ0FURSBSRVFVRVNULS0tLS0K";

  // Helper function to generate unique fabric names
  const generateUniqueFabricName = (
    prefix: string = "test-add-node"
  ): string => {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    return `${prefix}-${timestamp}-${random}`;
  };

  // Helper function to set up fabric details for testing
  const setupFabricDetails = (fabric: ESPRMFabric): void => {
    fabric.fabricDetails = {
      rootCa: "mock-root-ca",
      ipk: "mock-ipk",
      groupCatIdAdmin: "admin-cat-id",
      groupCatIdOperate: "operate-cat-id",
      matterUserId: "user-id",
      userCatId: "user-cat-id",
    };
  };

  // Helper function to create a test Matter fabric
  const createTestFabric = async (): Promise<ESPRMFabric> => {
    const fabricName = generateUniqueFabricName();
    const fabric = await esprmUser.createFabric({
      name: fabricName,
      description: "Test Fabric for issueNodeNoC testing",
      type: "home",
    });
    // Set up fabric details for testing
    setupFabricDetails(fabric);
    // Track for cleanup
    createdFabrics.push(fabric);
    return fabric;
  };

  // Helper function to create Fabric from group conversion
  const createFabricFromGroup = async (): Promise<ESPRMFabric> => {
    const groupName = generateUniqueFabricName("converted-group");
    const group = await esprmUser.createGroup({ name: groupName });
    // Track the group temporarily in case conversion fails
    createdGroups.push(group);

    try {
      const fabric = await group.convertToFabric();
      // Remove from groups list since it's now a fabric
      createdGroups = createdGroups.filter((g) => g.id !== group.id);
      // Set up fabric details for testing
      setupFabricDetails(fabric);
      // Track the fabric instead
      createdFabrics.push(fabric);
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
    // Cleanup testFabric if it exists
    if (testFabric && testFabric.id) {
      await safeDelete(testFabric, "testFabric");
    }

    // Cleanup tracked fabrics
    for (const fabric of createdFabrics) {
      await safeDelete(fabric, "fabric");
    }
    createdFabrics = [];

    // Cleanup tracked groups (those that weren't converted)
    for (const group of createdGroups) {
      await safeDelete(group, "group");
    }
    createdGroups = [];
  };

  // Mock API setup
  let originalAuthorizeRequest: any;
  let originalAdapter: ESPMatterCommissioningAdaptorInterface;
  let mockAdapter: ESPMatterCommissioningAdaptorInterface;

  beforeAll(async () => {
    // Configure authentication instance and login
    const authInstance = configureAuthInstance();
    esprmUser = await authInstance.login(testEmail, testPassword);
  }, 60000);

  beforeEach(() => {
    // Store original methods for mocking
    originalAuthorizeRequest = (ESPRMAPIManager as any).authorizeRequest;
    originalAdapter = ESPRMMatterBase.ESPMatterCommissioningAdaptor;

    // Set up mock adapter
    mockAdapter = {
      generateCSR: jest.fn(),
      startEcosystemCommissioning: jest.fn(),
      postMessage: jest.fn().mockResolvedValue(undefined),
    };
    ESPRMMatterBase.ESPMatterCommissioningAdaptor = (mockAdapter);
  });

  afterEach(async () => {
    // Restore original methods
    (ESPRMAPIManager as any).authorizeRequest = originalAuthorizeRequest;
    ESPRMMatterBase.ESPMatterCommissioningAdaptor = (originalAdapter);

    // Cleanup test resources
    await cleanupTestResources();
    testFabric = undefined as any;
  });

  afterAll(async () => {
    // Final cleanup to ensure no resources are left
    await cleanupTestResources();
  }, 30000);

  describe("Method Availability", () => {
    test("should have issueNodeNoC method available on ESPRMFabric instances", async () => {
      // Create a test Matter fabric
      testFabric = await createTestFabric();

      // Verify method exists
      expect(typeof testFabric.issueNodeNoC).toBe("function");
      expect(testFabric.issueNodeNoC).toBeInstanceOf(Function);
    }, 45000);

    test("should be instance of ESPRMFabric before calling issueNodeNoC", async () => {
      testFabric = await createTestFabric();

      expect(testFabric).toBeInstanceOf(ESPRMFabric);
      expect(testFabric.id).toBeDefined();
      expect(testFabric.name).toBeDefined();
      expect(testFabric.isMatter).toBe(true);
    }, 45000);
  });

  describe("Input Validation", () => {
    test("should throw error when adapter is not configured", async () => {
      testFabric = await createTestFabric();

      // Remove adapter
      ESPRMMatterBase.ESPMatterCommissioningAdaptor = (undefined as any);

      // Mock API response (should not be reached)
      (ESPRMAPIManager as any).authorizeRequest = jest.fn().mockResolvedValue({
        request_id: "should-not-reach",
        status: "pending",
        certificates: [],
      });

      await expect(
        testFabric.issueNodeNoC({
          csr: mockDeviceCSR,
        })
      ).rejects.toThrow(matterValidationErrorMessages.MISSING_MATTER_COMMISSIONING_ADAPTOR);
    }, 30000);

    test("should throw error when CSR is not provided", async () => {
      testFabric = await createTestFabric();

      await expect(
        testFabric.issueNodeNoC({
          csr: "",
        })
      ).rejects.toThrow(
        "ESPRMMatterValidationError: CSR (Certificate Signing Request) is required and cannot be empty."
      );
    }, 30000);

    test("should throw error when CSR is empty string", async () => {
      testFabric = await createTestFabric();

      await expect(
        testFabric.issueNodeNoC({
          csr: "",
        })
      ).rejects.toThrow(
        "ESPRMMatterValidationError: CSR (Certificate Signing Request) is required and cannot be empty."
      );
    }, 30000);

    test("should throw error when CSR is whitespace only", async () => {
      testFabric = await createTestFabric();

      await expect(
        testFabric.issueNodeNoC({
          csr: "   \t\n   ",
        })
      ).rejects.toThrow(
        "ESPRMMatterValidationError: CSR (Certificate Signing Request) is required and cannot be empty."
      );
    }, 30000);

    test("should accept valid CSR without optional parameters", async () => {
      testFabric = await createTestFabric();

      // Mock successful API response
      (ESPRMAPIManager as any).authorizeRequest = jest.fn().mockResolvedValue({
        request_id: "test-request-123",
        status: "pending",
        description: "Matter node added successfully, awaiting confirmation",
        certificates: [],
      });

      const response = await testFabric.issueNodeNoC({
        csr: mockDeviceCSR,
      });

      expect(response).toBeInstanceOf(ESPRMMatterCommissioningRequest);
      expect(response.requestId).toBe("test-request-123");
      expect(response.status).toBe("pending");
    }, 30000);

    test("should accept valid CSR with tags", async () => {
      testFabric = await createTestFabric();

      // Mock successful API response
      (ESPRMAPIManager as any).authorizeRequest = jest.fn().mockResolvedValue({
        request_id: "test-request-with-tags",
        status: "pending",
        description: "Matter node with tags added successfully",
        certificates: [],
      });

      const response = await testFabric.issueNodeNoC({
        csr: mockDeviceCSR,
        tags: ["device_type:light", "room:kitchen", "brand:espressif"],
      });

      expect(response).toBeInstanceOf(ESPRMMatterCommissioningRequest);
      expect(response.requestId).toBe("test-request-with-tags");
    }, 30000);

    test("should accept valid CSR with metadata", async () => {
      testFabric = await createTestFabric();

      // Mock successful API response
      (ESPRMAPIManager as any).authorizeRequest = jest.fn().mockResolvedValue({
        request_id: "test-request-with-metadata",
        status: "pending",
        description: "Matter node with metadata added successfully",
        certificates: [],
      });

      const response = await testFabric.issueNodeNoC({
        csr: mockDeviceCSR,
        metadata: {
          deviceType: "smart_light",
          manufacturer: "Espressif",
          model: "ESP32-C6",
          firmwareVersion: "1.0.0",
        },
      });

      expect(response).toBeInstanceOf(ESPRMMatterCommissioningRequest);
      expect(response.requestId).toBe("test-request-with-metadata");
    }, 30000);

    test("should accept valid CSR with both tags and metadata", async () => {
      testFabric = await createTestFabric();

      // Mock successful API response
      (ESPRMAPIManager as any).authorizeRequest = jest.fn().mockResolvedValue({
        request_id: "test-request-full",
        status: "pending",
        description: "Matter node with tags and metadata added successfully",
        certificates: [],
      });

      const response = await testFabric.issueNodeNoC({
        csr: mockDeviceCSR,
        tags: ["device_type:light", "room:living_room"],
        metadata: {
          deviceType: "smart_light",
          location: "living_room",
          capabilities: ["on_off", "brightness", "color"],
        },
      });

      expect(response).toBeInstanceOf(ESPRMMatterCommissioningRequest);
      expect(response.requestId).toBe("test-request-full");
    }, 30000);
  });

  describe("API Request Formation", () => {
    test("should create correct API request for basic CSR", async () => {
      testFabric = await createTestFabric();

      // Mock API to capture request
      let capturedRequest: any;
      (ESPRMAPIManager as any).authorizeRequest = jest
        .fn()
        .mockImplementation((config) => {
          capturedRequest = config;
          return Promise.resolve({
            request_id: "test-basic-request",
            status: "pending",
            description: "Basic CSR processed",
            certificates: [],
          });
        });

      await testFabric.issueNodeNoC({
        csr: mockDeviceCSR,
      });

      // Verify API request structure
      expect(capturedRequest).toBeDefined();
      expect(capturedRequest.method).toBe("PUT");
      expect(capturedRequest.headers["Content-Type"]).toBe("application/json");
      expect(capturedRequest.data).toBeDefined();
      expect(capturedRequest.data.operation).toBe("add");
      expect(capturedRequest.data.csr_type).toBe("node");
      expect(capturedRequest.data.csr_requests).toBeDefined();
      expect(capturedRequest.data.csr_requests.length).toBe(1);
      expect(capturedRequest.data.csr_requests[0].csr).toBe(mockDeviceCSR);
      expect(capturedRequest.data.csr_requests[0].group_id).toBe(testFabric.id);
    }, 30000);

    test("should include tags in API request when provided", async () => {
      testFabric = await createTestFabric();

      const testTags = [
        "device_type:switch",
        "room:bedroom",
        "brand:espressif",
      ];

      // Mock API to capture request
      let capturedRequest: any;
      (ESPRMAPIManager as any).authorizeRequest = jest
        .fn()
        .mockImplementation((config) => {
          capturedRequest = config;
          return Promise.resolve({
            request_id: "test-tags-request",
            status: "pending",
            description: "Tags included",
            certificates: [],
          });
        });

      await testFabric.issueNodeNoC({
        csr: mockDeviceCSR,
        tags: testTags,
      });

      // Verify tags are included in request
      expect(capturedRequest.data.tags).toEqual(testTags);
    }, 30000);

    test("should include metadata in API request when provided", async () => {
      testFabric = await createTestFabric();

      const testMetadata = {
        deviceType: "smart_switch",
        manufacturer: "Espressif Systems",
        model: "ESP32-H2",
        capabilities: ["on_off", "dimming"],
      };

      // Mock API to capture request
      let capturedRequest: any;
      (ESPRMAPIManager as any).authorizeRequest = jest
        .fn()
        .mockImplementation((config) => {
          capturedRequest = config;
          return Promise.resolve({
            request_id: "test-metadata-request",
            status: "pending",
            description: "Metadata included",
            certificates: [],
          });
        });

      await testFabric.issueNodeNoC({
        csr: mockDeviceCSR,
        metadata: testMetadata,
      });

      // Verify metadata is included in request
      expect(capturedRequest.data.metadata).toEqual(testMetadata);
    }, 30000);

    test("should not include tags in API request when empty array", async () => {
      testFabric = await createTestFabric();

      // Mock API to capture request
      let capturedRequest: any;
      (ESPRMAPIManager as any).authorizeRequest = jest
        .fn()
        .mockImplementation((config) => {
          capturedRequest = config;
          return Promise.resolve({
            request_id: "test-empty-tags",
            status: "pending",
            description: "Empty tags handled",
            certificates: [],
          });
        });

      await testFabric.issueNodeNoC({
        csr: mockDeviceCSR,
        tags: [], // Empty array
      });

      // Verify empty tags are not included in request
      expect(capturedRequest.data.tags).toBeUndefined();
    }, 30000);

    test("should not include metadata in API request when empty object", async () => {
      testFabric = await createTestFabric();

      // Mock API to capture request
      let capturedRequest: any;
      (ESPRMAPIManager as any).authorizeRequest = jest
        .fn()
        .mockImplementation((config) => {
          capturedRequest = config;
          return Promise.resolve({
            request_id: "test-empty-metadata",
            status: "pending",
            description: "Empty metadata handled",
            certificates: [],
          });
        });

      await testFabric.issueNodeNoC({
        csr: mockDeviceCSR,
        metadata: {}, // Empty object
      });

      // Verify empty metadata is not included in request
      expect(capturedRequest.data.metadata).toBeUndefined();
    }, 30000);

    test("should use correct fabric ID in API request", async () => {
      testFabric = await createTestFabric();

      // Mock API to capture request
      let capturedRequest: any;
      (ESPRMAPIManager as any).authorizeRequest = jest
        .fn()
        .mockImplementation((config) => {
          capturedRequest = config;
          return Promise.resolve({
            request_id: "test-fabric-id",
            status: "pending",
            description: "Fabric ID test",
            certificates: [],
          });
        });

      await testFabric.issueNodeNoC({
        csr: mockDeviceCSR,
      });

      // Verify correct fabric ID is used
      expect(capturedRequest.data.csr_requests[0].group_id).toBe(testFabric.id);
    }, 30000);
  });

  describe("ESPRMMatterCommissioningRequest Creation", () => {
    test("should create ESPRMMatterCommissioningRequest instance with correct properties", async () => {
      testFabric = await createTestFabric();

      // Mock successful API response
      (ESPRMAPIManager as any).authorizeRequest = jest.fn().mockResolvedValue({
        request_id: "commissioning-test-123",
        status: "pending",
        description: "Device added, awaiting confirmation",
        certificates: [
          {
            matter_node_id: "test-node-123",
            node_noc: "mock-device-cert",
          },
        ],
      });

      const commissioningRequest = await testFabric.issueNodeNoC({
        csr: mockDeviceCSR,
        deviceId: "test-device-123",
      });

      // Verify ESPRMMatterCommissioningRequest properties
      expect(commissioningRequest).toBeInstanceOf(
        ESPRMMatterCommissioningRequest
      );
      expect(commissioningRequest.requestId).toBe("commissioning-test-123");
      expect(commissioningRequest.groupId).toBe(testFabric.id);
      expect(commissioningRequest.status).toBe("pending");
      expect(commissioningRequest.description).toBe(
        "Device added, awaiting confirmation"
      );
      expect(commissioningRequest.certificates).toBeDefined();
      expect(commissioningRequest.certificates!.length).toBe(1);

      // Verify adapter postMessage was called
      expect(mockAdapter.postMessage).toHaveBeenCalledWith({
        type: "ISSUE_NODE_NOC_RESPONSE",
        data: expect.objectContaining({
          status: "pending",
          requestId: "commissioning-test-123",
          deviceId: "test-device-123",
          matterNodeId: "test-node-123",
          operationalCert: "mock-device-cert",
        }),
      });
    }, 30000);

    test("should create ESPRMMatterCommissioningRequest with empty certificates", async () => {
      testFabric = await createTestFabric();

      // Mock API response without certificates
      (ESPRMAPIManager as any).authorizeRequest = jest.fn().mockResolvedValue({
        request_id: "no-certs-123",
        status: "processing",
        description: "Processing device addition",
      });

      const commissioningRequest = await testFabric.issueNodeNoC({
        csr: mockDeviceCSR,
      });

      // Verify properties
      expect(commissioningRequest.requestId).toBe("no-certs-123");
      expect(commissioningRequest.status).toBe("processing");
      expect(commissioningRequest.certificates).toBeUndefined();
    }, 30000);

    test("should have working commissioning request methods", async () => {
      testFabric = await createTestFabric();

      // Mock successful API response
      (ESPRMAPIManager as any).authorizeRequest = jest.fn().mockResolvedValue({
        request_id: "method-test-456",
        status: "pending",
        description: "Ready for confirmation",
        certificates: [],
      });

      const commissioningRequest = await testFabric.issueNodeNoC({
        csr: mockDeviceCSR,
      });

      // Verify methods exist (we won't call them to avoid additional API calls)
      expect(typeof commissioningRequest.confirmMatterNodeCommissioning).toBe(
        "function"
      );
      expect(
        commissioningRequest.confirmMatterNodeCommissioning
      ).toBeInstanceOf(Function);
    }, 30000);
  });

  describe("Response Handling", () => {
    test("should handle successful response with all fields", async () => {
      testFabric = await createTestFabric();

      // Mock comprehensive API response
      (ESPRMAPIManager as any).authorizeRequest = jest.fn().mockResolvedValue({
        request_id: "comprehensive-test",
        status: "pending",
        description: "Matter device added successfully, awaiting confirmation",
        certificates: [
          {
            cert_type: "device",
            certificate: "device-certificate-data",
          },
          {
            cert_type: "intermediate",
            certificate: "intermediate-cert-data",
          },
        ],
      });

      const response = await testFabric.issueNodeNoC({
        csr: mockDeviceCSR,
        tags: ["device_type:sensor"],
        metadata: { location: "kitchen" },
      });

      expect(response.requestId).toBe("comprehensive-test");
      expect(response.groupId).toBe(testFabric.id);
      expect(response.status).toBe("pending");
      expect(response.description).toBe(
        "Matter device added successfully, awaiting confirmation"
      );
      expect(response.certificates).toBeDefined();
      expect(response.certificates!.length).toBe(2);
    }, 30000);

    test("should handle response with minimal fields", async () => {
      testFabric = await createTestFabric();

      // Mock minimal API response
      (ESPRMAPIManager as any).authorizeRequest = jest.fn().mockResolvedValue({
        request_id: "minimal-test",
        status: "processing",
      });

      const response = await testFabric.issueNodeNoC({
        csr: mockDeviceCSR,
      });

      expect(response.requestId).toBe("minimal-test");
      expect(response.groupId).toBe(testFabric.id);
      expect(response.status).toBe("processing");
      expect(response.description).toBeUndefined();
      expect(response.certificates).toBeUndefined();
    }, 30000);

    test("should handle various status values", async () => {
      testFabric = await createTestFabric();

      const statusValues = ["pending", "processing", "queued", "ready"];

      for (const status of statusValues) {
        // Mock API response with different status
        (ESPRMAPIManager as any).authorizeRequest = jest
          .fn()
          .mockResolvedValue({
            request_id: `status-test-${status}`,
            status: status,
            description: `Status: ${status}`,
            certificates: [],
          });

        const response = await testFabric.issueNodeNoC({
          csr: mockDeviceCSR,
        });

        expect(response.status).toBe(status);
        expect(response.requestId).toBe(`status-test-${status}`);
      }
    }, 30000);
  });

  describe("Error Handling", () => {
    test("should handle API error responses", async () => {
      testFabric = await createTestFabric();

      // Mock API error
      (ESPRMAPIManager as any).authorizeRequest = jest
        .fn()
        .mockRejectedValue(
          new Error("API Error: Invalid CSR format for Matter device")
        );

      await expect(
        testFabric.issueNodeNoC({
          csr: mockDeviceCSR,
        })
      ).rejects.toThrow("API Error: Invalid CSR format for Matter device");
    }, 30000);

    test("should handle network errors", async () => {
      testFabric = await createTestFabric();

      // Mock network error
      (ESPRMAPIManager as any).authorizeRequest = jest
        .fn()
        .mockRejectedValue(new Error("Network Error: Connection timeout"));

      await expect(
        testFabric.issueNodeNoC({
          csr: mockDeviceCSR,
        })
      ).rejects.toThrow("Network Error: Connection timeout");
    }, 30000);

    test("should handle malformed API responses", async () => {
      testFabric = await createTestFabric();

      // Mock malformed API response (missing request_id)
      (ESPRMAPIManager as any).authorizeRequest = jest.fn().mockResolvedValue({
        status: "pending",
        description: "Missing request ID",
        // Missing request_id field
      });

      const response = await testFabric.issueNodeNoC({
        csr: mockDeviceCSR,
      });

      // Should handle missing fields gracefully
      expect(response).toBeInstanceOf(ESPRMMatterCommissioningRequest);
      expect(response.requestId).toBeUndefined();
      expect(response.groupId).toBe(testFabric.id);
      expect(response.status).toBe("pending");
    }, 30000);

    test("should propagate try-catch errors correctly", async () => {
      testFabric = await createTestFabric();

      // Mock error that would be caught in try-catch
      (ESPRMAPIManager as any).authorizeRequest = jest
        .fn()
        .mockRejectedValue(new Error("Authorization failed: Invalid token"));

      await expect(
        testFabric.issueNodeNoC({
          csr: mockDeviceCSR,
        })
      ).rejects.toThrow("Authorization failed: Invalid token");
    }, 30000);
  });

  describe("Matter Fabric Integration", () => {
    test("should work with newly created Matter fabric", async () => {
      testFabric = await createTestFabric();

      // Mock successful API response
      (ESPRMAPIManager as any).authorizeRequest = jest.fn().mockResolvedValue({
        request_id: "new-fabric-test",
        status: "pending",
        description: "Node added to new fabric",
        certificates: [],
      });

      const response = await testFabric.issueNodeNoC({
        csr: mockDeviceCSR,
      });

      expect(response.groupId).toBe(testFabric.id);
      expect(response.requestId).toBe("new-fabric-test");
    }, 30000);

    test("should work with converted Matter fabric", async () => {
      testFabric = await createFabricFromGroup();

      // Mock successful API response
      (ESPRMAPIManager as any).authorizeRequest = jest.fn().mockResolvedValue({
        request_id: "converted-fabric-test",
        status: "pending",
        description: "Node added to converted fabric",
        certificates: [],
      });

      const response = await testFabric.issueNodeNoC({
        csr: mockDeviceCSR,
      });

      expect(response.groupId).toBe(testFabric.id);
      expect(response.requestId).toBe("converted-fabric-test");
    }, 45000);
  });

  describe("Edge Cases", () => {
    test("should handle very long CSR", async () => {
      testFabric = await createTestFabric();

      const longCSR = mockDeviceCSR.repeat(5); // Very long CSR

      // Mock successful API response
      (ESPRMAPIManager as any).authorizeRequest = jest.fn().mockResolvedValue({
        request_id: "long-csr-test",
        status: "pending",
        description: "Long CSR processed successfully",
        certificates: [],
      });

      const response = await testFabric.issueNodeNoC({
        csr: longCSR,
      });

      expect(response.requestId).toBe("long-csr-test");
    }, 30000);

    test("should handle large number of tags", async () => {
      testFabric = await createTestFabric();

      const manyTags = Array.from(
        { length: 20 },
        (_, i) => `tag_${i}:value_${i}`
      );

      // Mock API to capture request
      let capturedRequest: any;
      (ESPRMAPIManager as any).authorizeRequest = jest
        .fn()
        .mockImplementation((config) => {
          capturedRequest = config;
          return Promise.resolve({
            request_id: "many-tags-test",
            status: "pending",
            description: "Many tags processed",
            certificates: [],
          });
        });

      await testFabric.issueNodeNoC({
        csr: mockDeviceCSR,
        tags: manyTags,
      });

      expect(capturedRequest.data.tags).toEqual(manyTags);
      expect(capturedRequest.data.tags.length).toBe(20);
    }, 30000);

    test("should handle complex nested metadata", async () => {
      testFabric = await createTestFabric();

      const complexMetadata = {
        device: {
          info: {
            manufacturer: "Espressif Systems",
            model: "ESP32-C6-DevKitM-1",
            revision: "v1.0",
            serialNumber: "ESF240001234",
          },
          capabilities: {
            matter: {
              version: "1.0",
              clusters: ["OnOff", "LevelControl", "ColorControl"],
              endpoints: [
                { id: 1, type: "light" },
                { id: 2, type: "sensor" },
              ],
            },
            connectivity: ["WiFi", "Thread"],
            power: {
              type: "mains",
              voltage: "110-240V",
              consumption: "5W",
            },
          },
        },
        deployment: {
          location: {
            building: "Office Complex A",
            floor: 2,
            room: "Conference Room B",
            coordinates: { x: 12.5, y: 8.3 },
          },
          installation: {
            date: new Date().toISOString(),
            installer: "John Doe",
            notes: "Installed during office renovation",
          },
        },
      };

      // Mock API to capture request
      let capturedRequest: any;
      (ESPRMAPIManager as any).authorizeRequest = jest
        .fn()
        .mockImplementation((config) => {
          capturedRequest = config;
          return Promise.resolve({
            request_id: "complex-metadata-test",
            status: "pending",
            description: "Complex metadata processed",
            certificates: [],
          });
        });

      await testFabric.issueNodeNoC({
        csr: mockDeviceCSR,
        metadata: complexMetadata,
      });

      expect(capturedRequest.data.metadata).toEqual(complexMetadata);
    }, 30000);

    test("should handle special characters in tags and metadata", async () => {
      testFabric = await createTestFabric();

      const specialTags = [
        "device_type:智能灯",
        "room:café",
        "brand:Espressif™",
      ];
      const specialMetadata = {
        deviceName: "智能开关",
        location: "Café Münchën",
        description: "Smart switch with émojis 🎛️💡",
        unicode: "测试设备",
      };

      // Mock API to capture request
      let capturedRequest: any;
      (ESPRMAPIManager as any).authorizeRequest = jest
        .fn()
        .mockImplementation((config) => {
          capturedRequest = config;
          return Promise.resolve({
            request_id: "special-chars-test",
            status: "pending",
            description: "Special characters processed",
            certificates: [],
          });
        });

      await testFabric.issueNodeNoC({
        csr: mockDeviceCSR,
        tags: specialTags,
        metadata: specialMetadata,
      });

      expect(capturedRequest.data.tags).toEqual(specialTags);
      expect(capturedRequest.data.metadata).toEqual(specialMetadata);
    }, 30000);
  });

  describe("Interface Compliance", () => {
    test("should handle request matching ESPRMIssueNodeNoCRequest interface", async () => {
      testFabric = await createTestFabric();

      // Mock API to capture request
      let capturedRequest: any;
      (ESPRMAPIManager as any).authorizeRequest = jest
        .fn()
        .mockImplementation((config) => {
          capturedRequest = config;
          return Promise.resolve({
            request_id: "interface-test",
            status: "pending",
            description: "Interface compliance test",
            certificates: [],
          });
        });

      // Test with all interface properties
      await testFabric.issueNodeNoC({
        csr: mockDeviceCSR,
        tags: ["device_type:light", "room:kitchen"],
        metadata: {
          deviceType: "smart_light",
          manufacturer: "Espressif",
        },
      });

      // Verify request structure matches expected format
      expect(capturedRequest.data.csr_requests[0].csr).toBe(mockDeviceCSR);
      expect(capturedRequest.data.tags).toEqual([
        "device_type:light",
        "room:kitchen",
      ]);
      expect(capturedRequest.data.metadata).toEqual({
        deviceType: "smart_light",
        manufacturer: "Espressif",
      });
    }, 30000);

    test("should return ESPRMMatterCommissioningRequest instance", async () => {
      testFabric = await createTestFabric();

      // Mock API response
      (ESPRMAPIManager as any).authorizeRequest = jest.fn().mockResolvedValue({
        request_id: "instance-test",
        status: "pending",
        description: "Instance type test",
        certificates: [],
      });

      const response = await testFabric.issueNodeNoC({
        csr: mockDeviceCSR,
      });

      // Verify return type
      expect(response).toBeInstanceOf(ESPRMMatterCommissioningRequest);
      expect(typeof response.requestId).toBe("string");
      expect(typeof response.groupId).toBe("string");
      expect(typeof response.status).toBe("string");
      expect(typeof response.description).toBe("string");
    }, 30000);
  });
});

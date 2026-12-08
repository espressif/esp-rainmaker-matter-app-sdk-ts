/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMUser, ESPRMAPIManager } from "@espressif/rainmaker-base-sdk";
import { ESPRMFabric } from "../../src/ESPRMFabric";
import { ESPRMMatterBase } from "../../src/ESPRMMatterBase";
import "../../src/methods/ESPRMFabric/IssueUserNoC";
import "../../src/methods/ESPRMUser/CreateFabric";
import { configureAuthInstance } from "../utils/configureAuthInstance";
import { ESPMatterCommissioningAdaptorInterface } from "../../src/types/io/input";
import { describeIntegration } from "../utils/integrationTest";

describeIntegration("[Unit Test]: ESPRMFabric - issueUserNoC()", () => {
  let esprmUser: ESPRMUser;

  // Track all created resources for cleanup
  let createdFabrics: ESPRMFabric[] = [];

  // Track deleted resources to avoid duplicate delete calls
  const deletedResourceIds = new Set<string>();

  // Direct access to environment variables (loaded by jest.setup.ts)
  const testEmail = process.env.USERNAME!;
  const testPassword = process.env.PASSWORD!;

  // Mock CSR data
  const mockCSR =
    "LS0tLS1CRUdJTiBDRVJUSUZJQ0FURSBSRVFVRVNULS0tLS0KTUlJQ2FqQ0NBVklDQVFBd0dqRVlNQllHQTFVRUF3d1BUV0YwZEdWeVZYTmxja05CWVRCR0Jnc3Foa2lHOXcwQgpDUUVCQmdzcWhraUc5dzBCQ1FFQ01COEdDeXFHU0liM0RRRUpBUU1NRUhWelpYSXRiV0YwZEdWeUxXTnZiblJ5CmIyeHNaWEl3Z2dFaU1BMEdDU3FHU0liM0RRRUJBUVVBQTRJQkR3QXdnZ0VLQW9JQkFRRFF2bVJxT3lmV3pmTmwKLS0tLS1FTkQgQ0VSVElGSUNBVEUgUkVRVUVTVC0tLS0t";

  // Mock API response
  const mockSuccessResponse = {
    status: "success",
    description: "User NoC issued successfully",
    certificates: [
      {
        group_id: "test-fabric-id",
        matter_user_id: "user-123",
        user_noc: "mock-user-noc-certificate",
      },
    ],
  };

  // Helper function to generate unique test names
  const generateUniqueName = (prefix: string = "test-user-noc"): string => {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    return `${prefix}-${timestamp}-${random}`;
  };

  // Helper function to create a test Matter fabric
  const createTestFabric = async (): Promise<ESPRMFabric> => {
    const fabricName = generateUniqueName();
    const fabric = await esprmUser.createFabric({
      name: fabricName,
      description: "Test fabric for issueUserNoC testing",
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

  describe("Basic Functionality with Mocked Adapter", () => {
    test("should generate CSR via adapter and issue user NoC", async () => {
      const testFabric = await createTestFabric();

      // Mock adapter
      const mockAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn().mockResolvedValue({
          csr: mockCSR,
          metadata: { platform: "test" },
        }),
        startEcosystemCommissioning: jest.fn(),
        postMessage: jest.fn(),
      };

      ESPRMMatterBase.ESPMatterCommissioningAdaptor = (mockAdapter);

      // Mock API response
      ESPRMAPIManager.authorizeRequest = jest
        .fn()
        .mockResolvedValue(mockSuccessResponse);

      const result = await testFabric.issueUserNoC();

      // Verify adapter was called
      expect(mockAdapter.generateCSR).toHaveBeenCalledWith({
        groupId: testFabric.id,
        fabricId: testFabric.fabricId,
        name: testFabric.name,
      });

      // Verify API call
      expect(ESPRMAPIManager.authorizeRequest).toHaveBeenCalled();

      // Verify response
      expect(result).toBeDefined();
      expect(result.status).toBe("success");
      expect(result.description).toBe("User NoC issued successfully");
      expect(result.certificates).toBeDefined();
      expect(result.certificates!.length).toBe(1);
      expect(result.certificates![0].groupId).toBe("test-fabric-id");
      expect(result.certificates![0].matterUserId).toBe("user-123");
      expect(result.certificates![0].userNoC).toBe("mock-user-noc-certificate");
    }, 30000);

    test("should generate CSR with adapter even when metadata is provided", async () => {
      const testFabric = await createTestFabric();

      const testMetadata = {
        deviceType: "controller",
        platform: "test-platform",
        version: "1.0.0",
      };

      // Mock adapter
      const mockAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn().mockResolvedValue({
          csr: mockCSR,
          metadata: testMetadata,
        }),
        startEcosystemCommissioning: jest.fn(),
        postMessage: jest.fn(),
      };
      ESPRMMatterBase.ESPMatterCommissioningAdaptor = (mockAdapter);

      // Mock API to capture request
      let capturedRequest: any;
      ESPRMAPIManager.authorizeRequest = jest
        .fn()
        .mockImplementation((config) => {
          capturedRequest = config;
          return Promise.resolve(mockSuccessResponse);
        });

      const result = await testFabric.issueUserNoC();

      // Verify adapter was called
      expect(mockAdapter.generateCSR).toHaveBeenCalled();

      // Verify result is successful (metadata is not passed to API in current implementation)
      expect(result.status).toBe("success");
      expect(capturedRequest).toBeDefined();
    }, 30000);

    test("should send correct request data to API", async () => {
      const testFabric = await createTestFabric();

      // Mock adapter
      const mockAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn().mockResolvedValue({
          csr: mockCSR,
          metadata: { test: "data" },
        }),
        startEcosystemCommissioning: jest.fn(),
        postMessage: jest.fn(),
      };
      ESPRMMatterBase.ESPMatterCommissioningAdaptor = (mockAdapter);

      // Mock API to capture request
      let capturedRequest: any;
      ESPRMAPIManager.authorizeRequest = jest
        .fn()
        .mockImplementation((config) => {
          capturedRequest = config;
          return Promise.resolve(mockSuccessResponse);
        });

      await testFabric.issueUserNoC();

      // Verify request structure
      expect(capturedRequest).toBeDefined();
      expect(capturedRequest.data.operation).toBe("add");
      expect(capturedRequest.data.csr_type).toBe("user");
      expect(capturedRequest.data.csr_requests).toBeDefined();
      expect(capturedRequest.data.csr_requests.length).toBe(1);
      expect(capturedRequest.data.csr_requests[0].csr).toBe(mockCSR);
      expect(capturedRequest.data.csr_requests[0].group_id).toBe(testFabric.id);
    }, 30000);
  });

  describe("Response Handling", () => {
    test("should handle response with multiple certificates", async () => {
      const testFabric = await createTestFabric();

      // Mock adapter
      const mockAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn().mockResolvedValue({
          csr: mockCSR,
        }),
        startEcosystemCommissioning: jest.fn(),
        postMessage: jest.fn(),
      };
      ESPRMMatterBase.ESPMatterCommissioningAdaptor = (mockAdapter);

      // Mock API response with multiple certificates
      const multiCertResponse = {
        status: "success",
        description: "Multiple user NoCs issued",
        certificates: [
          {
            group_id: "fabric-1",
            matter_user_id: "user-1",
            user_noc: "cert-1",
          },
          {
            group_id: "fabric-2",
            matter_user_id: "user-2",
            user_noc: "cert-2",
          },
        ],
      };

      ESPRMAPIManager.authorizeRequest = jest
        .fn()
        .mockResolvedValue(multiCertResponse);

      const result = await testFabric.issueUserNoC();

      expect(result.certificates).toBeDefined();
      expect(result.certificates!.length).toBe(2);
      expect(result.certificates![0].groupId).toBe("fabric-1");
      expect(result.certificates![1].groupId).toBe("fabric-2");
    }, 30000);

    test("should handle response without certificates", async () => {
      const testFabric = await createTestFabric();

      // Mock adapter
      const mockAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn().mockResolvedValue({
          csr: mockCSR,
        }),
        startEcosystemCommissioning: jest.fn(),
        postMessage: jest.fn(),
      };
      ESPRMMatterBase.ESPMatterCommissioningAdaptor = (mockAdapter);

      // Mock API response without certificates
      const noCertResponse = {
        status: "success",
        description: "Request processed",
      };

      ESPRMAPIManager.authorizeRequest = jest
        .fn()
        .mockResolvedValue(noCertResponse);

      const result = await testFabric.issueUserNoC();

      expect(result.status).toBe("success");
      expect(result.certificates).toBeUndefined();
    }, 30000);

    test("should transform API response fields correctly", async () => {
      const testFabric = await createTestFabric();

      // Mock adapter
      const mockAdapter = {
        generateCSR: jest.fn().mockResolvedValue({
          csr: mockCSR,
        }),
        startEcosystemCommissioning: jest.fn(),
        postMessage: jest.fn(),
      };
      ESPRMMatterBase.ESPMatterCommissioningAdaptor = mockAdapter as any;

      (ESPRMAPIManager as any).authorizeRequest = jest
        .fn()
        .mockResolvedValue(mockSuccessResponse);

      const result = await testFabric.issueUserNoC();

      // Verify camelCase transformation
      expect(result.certificates![0]).toHaveProperty("groupId");
      expect(result.certificates![0]).toHaveProperty("matterUserId");
      expect(result.certificates![0]).toHaveProperty("userNoC");
      expect(result.certificates![0]).not.toHaveProperty("group_id");
      expect(result.certificates![0]).not.toHaveProperty("matter_user_id");
      expect(result.certificates![0]).not.toHaveProperty("user_noc");
    }, 30000);
  });

  describe("Error Handling", () => {
    test("should throw error when adapter is not configured", async () => {
      const testFabric = await createTestFabric();

      // Remove adapter
      ESPRMMatterBase.ESPMatterCommissioningAdaptor = undefined as any;

      await expect(testFabric.issueUserNoC()).rejects.toThrow();
    }, 30000);

    test("should throw error when CSR generation fails", async () => {
      const testFabric = await createTestFabric();

      // Mock adapter to fail CSR generation
      const mockAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest
          .fn()
          .mockRejectedValue(new Error("CSR generation failed")),
        startEcosystemCommissioning: jest.fn(),
        postMessage: jest.fn(),
      };
      ESPRMMatterBase.ESPMatterCommissioningAdaptor = (mockAdapter);

      await expect(testFabric.issueUserNoC()).rejects.toThrow(
        "CSR generation failed"
      );
    }, 30000);

    test("should throw error when adapter returns empty CSR", async () => {
      const testFabric = await createTestFabric();

      // Mock adapter to return empty CSR
      const mockAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn().mockResolvedValue({
          csr: "",
          metadata: {},
        }),
        startEcosystemCommissioning: jest.fn(),
        postMessage: jest.fn(),
      };
      ESPRMMatterBase.ESPMatterCommissioningAdaptor = (mockAdapter);

      await expect(testFabric.issueUserNoC()).rejects.toThrow(
        "ESPRMMatterValidationError: CSR (Certificate Signing Request) is required and cannot be empty."
      );
    }, 30000);

    test("should throw error when adapter returns null CSR", async () => {
      const testFabric = await createTestFabric();

      // Mock adapter to return null CSR
      const mockAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn().mockResolvedValue({
          csr: null,
          metadata: {},
        }),
        startEcosystemCommissioning: jest.fn(),
        postMessage: jest.fn(),
      };
      ESPRMMatterBase.ESPMatterCommissioningAdaptor = (mockAdapter);

      await expect(testFabric.issueUserNoC()).rejects.toThrow(
        "ESPRMMatterValidationError: CSR (Certificate Signing Request) is required and cannot be empty."
      );
    }, 30000);

    test("should throw error when API call fails", async () => {
      const testFabric = await createTestFabric();

      // Mock adapter
      const mockAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn().mockResolvedValue({
          csr: mockCSR,
        }),
        startEcosystemCommissioning: jest.fn(),
        postMessage: jest.fn(),
      };
      ESPRMMatterBase.ESPMatterCommissioningAdaptor = (mockAdapter);

      // Mock API to fail
      ESPRMAPIManager.authorizeRequest = jest
        .fn()
        .mockRejectedValue(new Error("API call failed"));

      await expect(testFabric.issueUserNoC()).rejects.toThrow(
        "API call failed"
      );
    }, 30000);

    test("should handle network timeout errors", async () => {
      const testFabric = await createTestFabric();

      // Mock adapter
      const mockAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn().mockResolvedValue({
          csr: mockCSR,
        }),
        startEcosystemCommissioning: jest.fn(),
        postMessage: jest.fn(),
      };
      ESPRMMatterBase.ESPMatterCommissioningAdaptor = (mockAdapter);

      // Mock API timeout
      ESPRMAPIManager.authorizeRequest = jest
        .fn()
        .mockRejectedValue(new Error("Network timeout"));

      await expect(testFabric.issueUserNoC()).rejects.toThrow(
        "Network timeout"
      );
    }, 30000);
  });

  describe("Adapter Integration", () => {
    test("should pass correct parameters to adapter generateCSR", async () => {
      const testFabric = await createTestFabric();

      // Mock adapter
      const mockAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn().mockResolvedValue({
          csr: mockCSR,
        }),
        startEcosystemCommissioning: jest.fn(),
        postMessage: jest.fn(),
      };

      ESPRMMatterBase.ESPMatterCommissioningAdaptor = (mockAdapter);

      ESPRMAPIManager.authorizeRequest = jest
        .fn()
        .mockResolvedValue(mockSuccessResponse);

      await testFabric.issueUserNoC();

      expect(mockAdapter.generateCSR).toHaveBeenCalledTimes(1);
      expect(mockAdapter.generateCSR).toHaveBeenCalledWith({
        groupId: testFabric.id,
        fabricId: testFabric.fabricId,
        name: testFabric.name,
      });
    }, 30000);

    test("should work with fabric that has explicit fabricId", async () => {
      const testFabric = await createTestFabric();
      testFabric.fabricId = "custom-fabric-id-123";

      // Mock adapter
      const mockAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn().mockResolvedValue({
          csr: mockCSR,
        }),
        startEcosystemCommissioning: jest.fn(),
        postMessage: jest.fn(),
      };
      ESPRMMatterBase.ESPMatterCommissioningAdaptor = (mockAdapter);

      ESPRMAPIManager.authorizeRequest = jest
        .fn()
        .mockResolvedValue(mockSuccessResponse);

      await testFabric.issueUserNoC();

      expect(mockAdapter.generateCSR).toHaveBeenCalledWith({
        groupId: testFabric.id,
        fabricId: "custom-fabric-id-123",
        name: testFabric.name,
      });
    }, 30000);

    test("should handle adapter returning metadata without CSR error", async () => {
      const testFabric = await createTestFabric();

      // Mock adapter with metadata but no CSR
      const mockAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn().mockResolvedValue({
          metadata: { test: "data" },
        }),
        startEcosystemCommissioning: jest.fn(),
        postMessage: jest.fn(),
      };
      ESPRMMatterBase.ESPMatterCommissioningAdaptor = (mockAdapter);

      await expect(testFabric.issueUserNoC()).rejects.toThrow(
        "ESPRMMatterValidationError"
      );
    }, 30000);
  });

  describe("API Request Formation", () => {
    test("should use correct HTTP method and endpoint", async () => {
      const testFabric = await createTestFabric();

      // Mock adapter
      const mockAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn().mockResolvedValue({
          csr: mockCSR,
        }),
        startEcosystemCommissioning: jest.fn(),
        postMessage: jest.fn(),
      };
      ESPRMMatterBase.ESPMatterCommissioningAdaptor = (mockAdapter);

      // Mock API to capture request
      let capturedRequest: any;
      ESPRMAPIManager.authorizeRequest = jest
        .fn()
        .mockImplementation((config) => {
          capturedRequest = config;
          return Promise.resolve(mockSuccessResponse);
        });

      await testFabric.issueUserNoC();

      expect(capturedRequest.method).toBe("PUT");
      expect(capturedRequest.url).toBeDefined();
    }, 30000);

    test("should not include metadata if adapter doesn't provide it", async () => {
      const testFabric = await createTestFabric();

      // Mock adapter without metadata
      const mockAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn().mockResolvedValue({
          csr: mockCSR,
        }),
        startEcosystemCommissioning: jest.fn(),
        postMessage: jest.fn(),
      };
      ESPRMMatterBase.ESPMatterCommissioningAdaptor = (mockAdapter);

      // Mock API to capture request
      let capturedRequest: any;
      ESPRMAPIManager.authorizeRequest = jest
        .fn()
        .mockImplementation((config) => {
          capturedRequest = config;
          return Promise.resolve(mockSuccessResponse);
        });

      await testFabric.issueUserNoC();

      expect(capturedRequest.data.metadata).toBeUndefined();
    }, 30000);

    test("should not include empty metadata object", async () => {
      const testFabric = await createTestFabric();

      // Mock adapter with empty metadata
      const mockAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn().mockResolvedValue({
          csr: mockCSR,
          metadata: {},
        }),
        startEcosystemCommissioning: jest.fn(),
        postMessage: jest.fn(),
      };
      ESPRMMatterBase.ESPMatterCommissioningAdaptor = (mockAdapter);

      // Mock API to capture request
      let capturedRequest: any;
      ESPRMAPIManager.authorizeRequest = jest
        .fn()
        .mockImplementation((config) => {
          capturedRequest = config;
          return Promise.resolve(mockSuccessResponse);
        });

      await testFabric.issueUserNoC();

      expect(capturedRequest.data.metadata).toBeUndefined();
    }, 30000);
  });

  describe("Method Availability", () => {
    test("should have issueUserNoC method available", async () => {
      const testFabric = await createTestFabric();

      expect(typeof testFabric.issueUserNoC).toBe("function");
      expect(testFabric.issueUserNoC).toBeInstanceOf(Function);
    }, 30000);

    test("should be callable on newly created fabric", async () => {
      const testFabric = await createTestFabric();

      expect(typeof testFabric.issueUserNoC).toBe("function");
    }, 30000);
  });

  describe("Edge Cases", () => {
    test("should handle very long CSR strings", async () => {
      const testFabric = await createTestFabric();

      const longCSR = mockCSR.repeat(10);

      // Mock adapter with long CSR
      const mockAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn().mockResolvedValue({
          csr: longCSR,
        }),
        startEcosystemCommissioning: jest.fn(),
        postMessage: jest.fn(),
      };
      ESPRMMatterBase.ESPMatterCommissioningAdaptor = (mockAdapter);

      ESPRMAPIManager.authorizeRequest = jest
        .fn()
        .mockResolvedValue(mockSuccessResponse);

      const result = await testFabric.issueUserNoC();

      expect(result.status).toBe("success");
    }, 30000);
  });

  describe("Concurrent Calls", () => {
    test("should handle multiple concurrent issueUserNoC calls", async () => {
      const testFabric = await createTestFabric();

      // Mock adapter
      const mockAdapter: ESPMatterCommissioningAdaptorInterface = {
        generateCSR: jest.fn().mockResolvedValue({
          csr: mockCSR,
        }),
        startEcosystemCommissioning: jest.fn(),
        postMessage: jest.fn(),
      };

      ESPRMMatterBase.ESPMatterCommissioningAdaptor = (mockAdapter);

      ESPRMAPIManager.authorizeRequest = jest
        .fn()
        .mockResolvedValue(mockSuccessResponse);

      // Make multiple concurrent calls
      const promises = Array.from({ length: 3 }, () =>
        testFabric.issueUserNoC()
      );
      const results = await Promise.all(promises);

      expect(results).toHaveLength(3);
      results.forEach((result) => {
        expect(result.status).toBe("success");
      });

      // Verify adapter was called for each request
      expect(mockAdapter.generateCSR).toHaveBeenCalledTimes(3);
    }, 30000);
  });
});

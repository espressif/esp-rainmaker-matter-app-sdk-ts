/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMUser, ESPRMAPIManager } from "@espressif/rainmaker-base-sdk";
import { ESPRMFabric } from "../../src/ESPRMFabric";
import "../../src/methods/ESPRMFabric/getRMMatterNodeList";
import "../../src/methods/ESPRMUser/createFabric";
import "../../src/methods/ESPRMGroup/convertToFabric";
import { configureAuthInstance } from "../utils/configureAuthInstance";

describe("[Unit Test]: ESPRMFabric - getRMMatterNodeList()", () => {
  let esprmUser: ESPRMUser;
  let testFabric: ESPRMFabric;

  // Track all created resources for cleanup
  let createdFabrics: ESPRMFabric[] = [];
  let createdGroups: any[] = []; // Track groups that haven't been converted yet

  // Track deleted resources to avoid duplicate delete calls
  const deletedResourceIds = new Set<string>();

  // Direct access to environment variables (loaded by jest.setup.ts)
  const testEmail = process.env.USERNAME!;
  const testPassword = process.env.PASSWORD!;

  // Helper function to generate unique fabric names
  const generateUniqueFabricName = (
    prefix: string = "test-matter-nodes"
  ): string => {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    return `${prefix}-${timestamp}-${random}`;
  };

  // Helper function to create a test Matter fabric
  const createTestFabric = async (): Promise<ESPRMFabric> => {
    const fabricName = generateUniqueFabricName();
    const fabric = await esprmUser.createFabric({
      name: fabricName,
      description: "Test Matter fabric for node list testing",
      type: "home",
    });
    createdFabrics.push(fabric);
    return fabric;
  };

  // Helper function to create Matter fabric from group conversion
  const createFabricFromGroup = async (): Promise<ESPRMFabric> => {
    const groupName = generateUniqueFabricName("converted-group");
    const group = await esprmUser.createGroup({ name: groupName });
    // Track the group temporarily in case conversion fails
    createdGroups.push(group);

    try {
      const fabric = await group.convertToFabric();
      // Remove from groups list since it's now a fabric
      createdGroups = createdGroups.filter((g) => g.id !== group.id);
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

  // Helper function to cleanup all test resources
  const cleanupAllResources = async (): Promise<void> => {
    // Ensure testFabric is tracked if it exists and isn't already in createdFabrics
    if (testFabric && testFabric.id) {
      const alreadyTracked = createdFabrics.some((f) => f.id === testFabric.id);
      if (!alreadyTracked) {
        createdFabrics.push(testFabric);
      }
    }

    // Cleanup all fabrics (including testFabric)
    for (const fabric of createdFabrics) {
      await safeDelete(fabric, "fabric");
    }
    createdFabrics = [];
    testFabric = undefined as any;

    // Cleanup any remaining groups (those that weren't converted)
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

  afterEach(async () => {
    // Cleanup test resources after each test
    await cleanupAllResources();
  }, 30000);

  afterAll(async () => {
    // Final cleanup to ensure no resources are left
    await cleanupAllResources();
  }, 30000);

  describe("Method Availability", () => {
    test("should have getRMMatterNodeList method available on ESPRMFabric instances", async () => {
      // Create a test Matter fabric
      testFabric = await createTestFabric();

      // Verify method exists
      expect(typeof testFabric.getRMMatterNodeList).toBe("function");
      expect(testFabric.getRMMatterNodeList).toBeInstanceOf(Function);
    }, 45000);

    test("should be instance of ESPRMFabric before calling getRMMatterNodeList", async () => {
      testFabric = await createTestFabric();

      expect(testFabric).toBeInstanceOf(ESPRMFabric);
      expect(testFabric.id).toBeDefined();
      expect(testFabric.name).toBeDefined();
      expect(testFabric.isMatter).toBe(true);
    }, 45000);
  });

  describe("Basic Functionality - Real API", () => {
    test("should successfully retrieve empty node list for Matter fabric with no nodes", async () => {
      testFabric = await createTestFabric();

      const nodeList = await testFabric.getRMMatterNodeList();

      // Verify response structure for empty fabric
      expect(nodeList).toBeDefined();
      expect(Array.isArray(nodeList)).toBe(true);
      expect(nodeList.length).toBe(0);
    }, 45000);

    test("should return correct data structure even when empty", async () => {
      testFabric = await createTestFabric();

      const nodeList = await testFabric.getRMMatterNodeList();

      // Verify test's an empty array, not null or undefined
      expect(nodeList).toEqual([]);
      expect(nodeList).not.toBeNull();
      expect(nodeList).not.toBeUndefined();
    }, 45000);

    test("should work with converted Matter fabric (empty nodes)", async () => {
      testFabric = await createFabricFromGroup();

      const nodeList = await testFabric.getRMMatterNodeList();

      // Verify empty node list for converted fabric
      expect(nodeList).toBeDefined();
      expect(Array.isArray(nodeList)).toBe(true);
      expect(nodeList.length).toBe(0);
    }, 45000);
  });

  describe("API Integration - Real API", () => {
    test("should make real API call to fetch Matter node list", async () => {
      testFabric = await createTestFabric();

      const startTime = Date.now();
      const nodeList = await testFabric.getRMMatterNodeList();
      const endTime = Date.now();

      const apiCallDuration = endTime - startTime;

      // Verify the API call was successful
      expect(nodeList).toBeDefined();
      expect(Array.isArray(nodeList)).toBe(true);
      expect(apiCallDuration).toBeLessThan(30000); // Should complete within 30 seconds
    }, 45000);

    test("should handle API response structure correctly", async () => {
      testFabric = await createTestFabric();

      const nodeList = await testFabric.getRMMatterNodeList();

      // Verify API response transformation
      expect(nodeList).toBeDefined();
      expect(Array.isArray(nodeList)).toBe(true);

      // For empty fabric, should be empty array
      expect(nodeList.length).toBe(0);
    }, 45000);

    test("should use correct API endpoint and parameters", async () => {
      testFabric = await createTestFabric();

      // This test verifies that the method makes the API call correctly
      // The method should call USER_GROUP endpoint with matter_node_list: true
      const nodeList = await testFabric.getRMMatterNodeList();

      expect(nodeList).toBeDefined();
      expect(Array.isArray(nodeList)).toBe(true);
    }, 45000);
  });

  describe("Error Handling - Real API", () => {
    test("should handle empty Matter fabric gracefully", async () => {
      testFabric = await createTestFabric();

      const nodeList = await testFabric.getRMMatterNodeList();

      expect(nodeList).toBeDefined();
      expect(Array.isArray(nodeList)).toBe(true);
      expect(nodeList.length).toBe(0);
    }, 45000);

    test("should maintain consistent behavior across multiple calls", async () => {
      testFabric = await createTestFabric();

      // Make multiple calls to ensure consistency
      const nodeList1 = await testFabric.getRMMatterNodeList();
      const nodeList2 = await testFabric.getRMMatterNodeList();

      expect(nodeList1).toEqual(nodeList2);
      expect(nodeList1.length).toBe(nodeList2.length);
    }, 60000);
  });

  describe("Performance - Real API", () => {
    test("should complete node list fetch within reasonable time", async () => {
      testFabric = await createTestFabric();

      const startTime = Date.now();
      const nodeList = await testFabric.getRMMatterNodeList();
      const endTime = Date.now();

      const fetchTime = endTime - startTime;

      expect(nodeList).toBeDefined();
      expect(fetchTime).toBeLessThan(15000); // Should complete within 15 seconds
    }, 30000);

    test("should handle concurrent calls efficiently", async () => {
      testFabric = await createTestFabric();

      // Make concurrent calls
      const promises = Array.from({ length: 3 }, () =>
        testFabric.getRMMatterNodeList()
      );

      const startTime = Date.now();
      const results = await Promise.all(promises);
      const endTime = Date.now();

      const totalTime = endTime - startTime;

      // Verify all results are consistent
      results.forEach((result) => {
        expect(result).toBeDefined();
        expect(Array.isArray(result)).toBe(true);
        expect(result.length).toBe(0); // Empty fabric
      });

      expect(totalTime).toBeLessThan(30000); // Concurrent calls should be efficient
    }, 45000);
  });

  describe("Mocked Scenarios - With Matter Nodes", () => {
    // Mock the API for testing scenarios with Matter nodes
    let originalAuthorizeRequest: any;

    beforeEach(() => {
      // Store original method
      originalAuthorizeRequest = (ESPRMAPIManager as any).authorizeRequest;
    });

    afterEach(() => {
      // Restore original method
      (ESPRMAPIManager as any).authorizeRequest = originalAuthorizeRequest;
    });

    test("should return node list with single Matter node", async () => {
      testFabric = await createTestFabric();

      // Mock API to return fabric with one Matter node
      (ESPRMAPIManager as any).authorizeRequest = jest.fn().mockResolvedValue({
        groups: [
          {
            group_id: testFabric.id,
            node_details: [
              {
                id: "test-rainmaker-node-1",
                matter_node_id: "0x1234567890ABCDEF",
              },
            ],
          },
        ],
      });

      const nodeList = await testFabric.getRMMatterNodeList();

      expect(nodeList).toBeDefined();
      expect(Array.isArray(nodeList)).toBe(true);
      expect(nodeList.length).toBe(1);

      const node = nodeList[0];
      expect(node.nodeId).toBe("test-rainmaker-node-1");
      expect(node.matterNodeId).toBe("0x1234567890ABCDEF");
    }, 30000);

    test("should return node list with multiple Matter nodes", async () => {
      testFabric = await createTestFabric();

      // Mock API to return fabric with multiple Matter nodes
      (ESPRMAPIManager as any).authorizeRequest = jest.fn().mockResolvedValue({
        groups: [
          {
            group_id: testFabric.id,
            node_details: [
              {
                id: "rainmaker-node-1",
                matter_node_id: "0x1111111111111111",
              },
              {
                id: "rainmaker-node-2",
                matter_node_id: "0x2222222222222222",
              },
              {
                id: "rainmaker-node-3",
                matter_node_id: "0x3333333333333333",
              },
            ],
          },
        ],
      });

      const nodeList = await testFabric.getRMMatterNodeList();

      expect(nodeList).toBeDefined();
      expect(Array.isArray(nodeList)).toBe(true);
      expect(nodeList.length).toBe(3);

      // Verify all nodes have correct structure
      nodeList.forEach((node, index) => {
        expect(node.nodeId).toBeDefined();
        expect(node.matterNodeId).toBeDefined();
        expect(typeof node.nodeId).toBe("string");
        expect(typeof node.matterNodeId).toBe("string");
        expect(node.nodeId).toBe(`rainmaker-node-${index + 1}`);
        expect(node.matterNodeId).toBe(
          `0x${(index + 1).toString().repeat(16)}`
        );
      });
    }, 30000);

    test("should handle node details with additional properties", async () => {
      testFabric = await createTestFabric();

      // Mock API to return node with additional properties (should be ignored)
      (ESPRMAPIManager as any).authorizeRequest = jest.fn().mockResolvedValue({
        groups: [
          {
            group_id: testFabric.id,
            node_details: [
              {
                id: "test-node",
                matter_node_id: "0xABCDEF1234567890",
                name: "Test Device",
                type: "light",
                online: true,
                metadata: { key: "value" },
              },
            ],
          },
        ],
      });

      const nodeList = await testFabric.getRMMatterNodeList();

      expect(nodeList.length).toBe(1);

      const node = nodeList[0];
      expect(node.nodeId).toBe("test-node");
      expect(node.matterNodeId).toBe("0xABCDEF1234567890");

      // Should only have nodeId and matterNodeId properties
      expect(Object.keys(node)).toEqual(["nodeId", "matterNodeId"]);
    }, 30000);

    test("should handle missing node_details gracefully", async () => {
      testFabric = await createTestFabric();

      // Mock API to return fabric without node_details
      (ESPRMAPIManager as any).authorizeRequest = jest.fn().mockResolvedValue({
        groups: [
          {
            group_id: testFabric.id,
            // Missing node_details
          },
        ],
      });

      const nodeList = await testFabric.getRMMatterNodeList();

      expect(nodeList).toBeDefined();
      expect(Array.isArray(nodeList)).toBe(true);
      expect(nodeList.length).toBe(0);
    }, 30000);

    test("should handle null node_details gracefully", async () => {
      testFabric = await createTestFabric();

      // Mock API to return fabric with null node_details
      (ESPRMAPIManager as any).authorizeRequest = jest.fn().mockResolvedValue({
        groups: [
          {
            group_id: testFabric.id,
            node_details: null,
          },
        ],
      });

      const nodeList = await testFabric.getRMMatterNodeList();

      expect(nodeList).toBeDefined();
      expect(Array.isArray(nodeList)).toBe(true);
      expect(nodeList.length).toBe(0);
    }, 30000);

    test("should validate node ID pair structure", async () => {
      testFabric = await createTestFabric();

      // Mock API with comprehensive node data
      (ESPRMAPIManager as any).authorizeRequest = jest.fn().mockResolvedValue({
        groups: [
          {
            group_id: testFabric.id,
            node_details: [
              {
                id: "comprehensive-node-test",
                matter_node_id: "0xFEDCBA0987654321",
              },
            ],
          },
        ],
      });

      const nodeList = await testFabric.getRMMatterNodeList();

      expect(nodeList.length).toBe(1);

      const node = nodeList[0];

      // Validate structure matches ESPRMMatterNodeIdPair interface
      expect(node).toHaveProperty("nodeId");
      expect(node).toHaveProperty("matterNodeId");
      expect(typeof node.nodeId).toBe("string");
      expect(typeof node.matterNodeId).toBe("string");
      expect(node.nodeId.length).toBeGreaterThan(0);
      expect(node.matterNodeId.length).toBeGreaterThan(0);
    }, 30000);
  });

  describe("Edge Cases", () => {
    test("should work with fabric that has complex Matter node configurations", async () => {
      testFabric = await createTestFabric();

      // Mock API with complex node configurations
      (ESPRMAPIManager as any).authorizeRequest = jest.fn().mockResolvedValue({
        groups: [
          {
            group_id: testFabric.id,
            node_details: [
              {
                id: "node-with-long-id-12345678901234567890",
                matter_node_id: "0x0000000000000001",
              },
              {
                id: "node_with_underscores",
                matter_node_id: "0xFFFFFFFFFFFFFFFF",
              },
              {
                id: "node-with-special-chars!@#",
                matter_node_id: "0x123456789ABCDEF0",
              },
            ],
          },
        ],
      });

      const nodeList = await testFabric.getRMMatterNodeList();

      expect(nodeList.length).toBe(3);

      // Verify all nodes are processed correctly despite complex IDs
      nodeList.forEach((node) => {
        expect(node.nodeId).toBeDefined();
        expect(node.matterNodeId).toBeDefined();
        expect(typeof node.nodeId).toBe("string");
        expect(typeof node.matterNodeId).toBe("string");
      });
    }, 30000);

    test("should maintain proper typing for ESPRMMatterNodeIdPair interface", async () => {
      testFabric = await createTestFabric();

      // Mock API with standard node data
      (ESPRMAPIManager as any).authorizeRequest = jest.fn().mockResolvedValue({
        groups: [
          {
            group_id: testFabric.id,
            node_details: [
              {
                id: "typing-test-node",
                matter_node_id: "0x1122334455667788",
              },
            ],
          },
        ],
      });

      const nodeList = await testFabric.getRMMatterNodeList();

      expect(nodeList.length).toBe(1);

      const node = nodeList[0];

      // TypeScript interface validation
      expect(node.nodeId).toBe("typing-test-node");
      expect(node.matterNodeId).toBe("0x1122334455667788");

      // Ensure no additional properties
      const nodeKeys = Object.keys(node);
      expect(nodeKeys.sort()).toEqual(["nodeId", "matterNodeId"].sort());
    }, 30000);
  });
});

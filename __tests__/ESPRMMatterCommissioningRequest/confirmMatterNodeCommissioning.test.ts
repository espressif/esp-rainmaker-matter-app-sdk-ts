/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMAPIManager } from "@espressif/rainmaker-base-sdk";
import { ESPRMMatterCommissioningRequest } from "../../src/ESPRMMatterCommissioningRequest";
import { ESPRMMatterNodeType } from "../../src/utils/constants";
import "../../src/methods/ESPRMMatterCommissioningRequest/ConfirmMatterNodeCommissioning";

describe("[Unit Test]: ESPRMMatterCommissioningRequest with Mocked API", () => {
  let commissioningRequest: ESPRMMatterCommissioningRequest;

  // Mock data for testing
  const mockRequestData = {
    requestId: "test-request-123",
    groupId: "test-group-456",
    status: "pending",
    description: "Test commissioning request",
    certificates: [
      { type: "device", certificate: "mock-device-cert" },
      { type: "intermediate", certificate: "mock-intermediate-cert" },
    ],
  };

  // Mock API setup
  let originalAuthorizeRequest: any;

  beforeEach(() => {
    // Store original method for mocking
    originalAuthorizeRequest = (ESPRMAPIManager as any).authorizeRequest;

    // Create fresh commissioning request for each test
    commissioningRequest = new ESPRMMatterCommissioningRequest(mockRequestData);
  });

  afterEach(() => {
    // Restore original method
    (ESPRMAPIManager as any).authorizeRequest = originalAuthorizeRequest;
  });

  describe("Constructor", () => {
    test("should create ESPRMMatterCommissioningRequest instance with correct properties", () => {
      expect(commissioningRequest).toBeInstanceOf(
        ESPRMMatterCommissioningRequest
      );
      expect(commissioningRequest.requestId).toBe("test-request-123");
      expect(commissioningRequest.groupId).toBe("test-group-456");
      expect(commissioningRequest.status).toBe("pending");
      expect(commissioningRequest.description).toBe(
        "Test commissioning request"
      );
      expect(commissioningRequest.certificates).toBeDefined();
      expect(commissioningRequest.certificates!.length).toBe(2);
    });

    test("should create instance without certificates", () => {
      const requestDataNoCerts = {
        requestId: "no-certs-123",
        groupId: "group-456",
        status: "processing",
        description: "No certificates",
      };

      const instance = new ESPRMMatterCommissioningRequest(requestDataNoCerts);

      expect(instance.requestId).toBe("no-certs-123");
      expect(instance.certificates).toBeUndefined();
    });

    test("should handle empty certificates array", () => {
      const requestDataEmptyCerts = {
        ...mockRequestData,
        certificates: [],
      };

      const instance = new ESPRMMatterCommissioningRequest(
        requestDataEmptyCerts
      );

      expect(instance.certificates).toBeDefined();
      expect(instance.certificates!.length).toBe(0);
    });
  });

  describe("confirmMatterNodeCommissioning (Enhanced Method)", () => {
    describe("Input Validation", () => {
      test("should throw error when request ID is empty", async () => {
        commissioningRequest.requestId = "";

        await expect(
          commissioningRequest.confirmMatterNodeCommissioning({
            nodeType: ESPRMMatterNodeType.pureMatter,
            status: "success",
          })
        ).rejects.toThrow(
          "ESPRMMatterValidationError: Request ID is required and cannot be empty."
        );
      });

      test("should throw error when group ID is empty", async () => {
        commissioningRequest.groupId = "";

        await expect(
          commissioningRequest.confirmMatterNodeCommissioning({
            nodeType: ESPRMMatterNodeType.pureMatter,
            status: "success",
          })
        ).rejects.toThrow(
          "ESPRMMatterValidationError: Group ID is required and cannot be empty."
        );
      });

      test("should throw error when status is invalid", async () => {
        await expect(
          commissioningRequest.confirmMatterNodeCommissioning({
            nodeType: ESPRMMatterNodeType.pureMatter,
            status: "invalid" as any,
          })
        ).rejects.toThrow(
          "ESPRMMatterValidationError: Status must be either 'success' or 'failed'."
        );
      });

      test("should throw error for unsupported node type", async () => {
        await expect(
          commissioningRequest.confirmMatterNodeCommissioning({
            nodeType: "unsupported" as any,
            status: "success",
          })
        ).rejects.toThrow(
          "ESPRMMatterValidationError: Unsupported node type. Must be 'pure_matter' or 'rainmaker_matter'."
        );
      });
    });

    describe("Pure Matter Node Confirmation", () => {
      test("should handle pure Matter node confirmation successfully", async () => {
        // Mock successful API response
        (ESPRMAPIManager as any).authorizeRequest = jest
          .fn()
          .mockResolvedValue({
            status: "success",
            description: "Pure Matter node confirmed",
          });

        const response =
          await commissioningRequest.confirmMatterNodeCommissioning({
            nodeType: ESPRMMatterNodeType.pureMatter,
            status: "success",
          });

        expect(response.status).toBe("success");
        expect(response.description).toBe("Pure Matter node confirmed");
      });

      test("should include metadata in pure Matter node request", async () => {
        // Mock API to capture request
        let capturedRequest: any;
        (ESPRMAPIManager as any).authorizeRequest = jest
          .fn()
          .mockImplementation((config) => {
            capturedRequest = config;
            return Promise.resolve({
              status: "success",
              description: "Pure Matter with metadata",
            });
          });

        const testMetadata = {
          deviceType: "switch",
          capabilities: ["on_off"],
        };

        await commissioningRequest.confirmMatterNodeCommissioning({
          nodeType: ESPRMMatterNodeType.pureMatter,
          status: "success",
          metadata: testMetadata,
        });

        expect(capturedRequest.data.metadata).toEqual(testMetadata);
      });

      test("should handle pure Matter node confirmation failure", async () => {
        // Mock API error for pure Matter
        (ESPRMAPIManager as any).authorizeRequest = jest
          .fn()
          .mockRejectedValue(new Error("Pure Matter confirmation failed"));

        await expect(
          commissioningRequest.confirmMatterNodeCommissioning({
            nodeType: ESPRMMatterNodeType.pureMatter,
            status: "success",
          })
        ).rejects.toThrow("Pure Matter confirmation failed");
      });
    });

    describe("RainMaker + Matter Node Confirmation", () => {
      const rainmakerRequest = {
        nodeType: ESPRMMatterNodeType.rainmakerMatter,
        status: "success" as const,
        rainmakerNodeId: "rm-node-123",
        matterNodeId: "matter-node-456",
        challengeResponse: "challenge-response-data",
      };

      test("should validate RainMaker node ID", async () => {
        await expect(
          commissioningRequest.confirmMatterNodeCommissioning({
            ...rainmakerRequest,
            rainmakerNodeId: "",
          })
        ).rejects.toThrow(
          "ESPRMMatterValidationError: RainMaker node ID is required for RainMaker + Matter nodes."
        );
      });

      test("should validate Matter node ID", async () => {
        await expect(
          commissioningRequest.confirmMatterNodeCommissioning({
            ...rainmakerRequest,
            matterNodeId: "",
          })
        ).rejects.toThrow(
          "ESPRMMatterValidationError: Matter node ID is required for RainMaker + Matter nodes."
        );
      });

      test("should validate challenge response", async () => {
        await expect(
          commissioningRequest.confirmMatterNodeCommissioning({
            ...rainmakerRequest,
            challengeResponse: "",
          })
        ).rejects.toThrow(
          "ESPRMMatterValidationError: Challenge response is required for RainMaker + Matter nodes."
        );
      });

      test("should handle RainMaker + Matter node confirmation successfully", async () => {
        // Mock successful challenge auth response
        (ESPRMAPIManager as any).authorizeRequest = jest
          .fn()
          .mockResolvedValue({
            status: "success",
            description: "RainMaker + Matter node confirmed",
            is_rainmaker_node: true,
            node_metadata: {
              deviceType: "smart_switch",
              firmwareVersion: "1.0.0",
            },
          });

        const response =
          await commissioningRequest.confirmMatterNodeCommissioning(
            rainmakerRequest
          );

        expect(response.status).toBe("success");
        expect(response.description).toBe("RainMaker + Matter node confirmed");
        expect((response as any).isRainmakerNode).toBe(true);
        expect((response as any).rainmakerNodeId).toBe("rm-node-123");
        expect((response as any).matterNodeId).toBe("matter-node-456");
        expect((response as any).nodeMetadata).toBeDefined();
      });
    });
  });

  describe("Edge Cases", () => {
    test("should handle very long request IDs", () => {
      const longRequestId = "a".repeat(1000);
      const instance = new ESPRMMatterCommissioningRequest({
        ...mockRequestData,
        requestId: longRequestId,
      });

      expect(instance.requestId).toBe(longRequestId);
    });

    test("should handle special characters in IDs", () => {
      const specialRequestId = "request-123!@#$%^&*()_+-=[]{}|;:,.<>?";
      const instance = new ESPRMMatterCommissioningRequest({
        ...mockRequestData,
        requestId: specialRequestId,
      });

      expect(instance.requestId).toBe(specialRequestId);
    });

    test("should handle unicode characters in descriptions", () => {
      const unicodeDescription = "Test 测试 🎯 émojis and spéciål chars";
      const instance = new ESPRMMatterCommissioningRequest({
        ...mockRequestData,
        description: unicodeDescription,
      });

      expect(instance.description).toBe(unicodeDescription);
    });

    test("should handle large certificates arrays", () => {
      const largeCertificates = Array.from({ length: 100 }, (_, i) => ({
        type: `cert-${i}`,
        certificate: `certificate-data-${i}`,
      }));

      const instance = new ESPRMMatterCommissioningRequest({
        ...mockRequestData,
        certificates: largeCertificates,
      });

      expect(instance.certificates!.length).toBe(100);
    });
  });

  describe("Method Availability", () => {
    test("should have all required methods available", () => {
      expect(typeof commissioningRequest.confirmMatterNodeCommissioning).toBe(
        "function"
      );
    });

    test("should have all properties accessible", () => {
      expect(commissioningRequest.requestId).toBeDefined();
      expect(commissioningRequest.groupId).toBeDefined();
      expect(commissioningRequest.status).toBeDefined();
      expect(commissioningRequest.description).toBeDefined();
    });
  });
});

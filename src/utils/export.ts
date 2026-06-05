/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

// Re-export constants
export * from "./constants";

// Re-export Matter node utilities
export { isMatterNode, buildMatterEndpoints } from "./matterNodeUtils";

// Re-export fail-safe build helpers
export {
  failSafeBuild,
  failSafeBuildAll,
  logTransformError,
} from "./failSafeBuild";
export type {
  MatterTransformErrorCode,
  FailSafeBuildContext,
  TransformErrorLogContext,
} from "./failSafeBuild";

// Re-export group request query builders
export {
  GroupQueryOptions,
  parseGroupQueryParams,
  processGroupParams,
} from "./groupRequestParams";

// Re-export error classes
export { ESPRMMatterValidationError } from "./error/ESPRMMatterValidationError";
export { ESPRMMatterCommissioningError } from "./error/ESPRMMatterCommissioningError";
export { ESPRMMatterFabricError } from "./error/ESPRMMatterFabricError";

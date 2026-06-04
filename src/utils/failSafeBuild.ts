/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { MatterTransformErrorCodes } from "./constants";
import { matterTransformErrorMessages } from "./error/errorMessages";

type MatterTransformErrorCode =
  (typeof MatterTransformErrorCodes)[keyof typeof MatterTransformErrorCodes];

type FailSafeBuildContext = Record<string, unknown>;

type TransformErrorLogContext = FailSafeBuildContext & {
  reason?: string;
};

/**
 * Soft-logs a Matter transform failure with a stable error code, message, and
 * structured context. Centralizes warn output so log shape can evolve in one place.
 */
function logTransformError(
  code: MatterTransformErrorCode,
  context: TransformErrorLogContext = {}
): void {
  const { reason, ...details } = context;

  console.warn(matterTransformErrorMessages[code], {
    code,
    ...details,
    ...(reason !== undefined ? { reason } : {}),
  });
}

/**
 * Runs a build step and absorbs failures at this level only — logs the error
 * and returns `undefined` so sibling and parent builds can continue.
 */
function failSafeBuild<T>(
  code: MatterTransformErrorCode,
  context: FailSafeBuildContext,
  fn: () => T
): T | undefined {
  try {
    return fn();
  } catch (error) {
    logTransformError(code, {
      ...context,
      reason: error instanceof Error ? error.message : String(error),
    });
    return undefined;
  }
}

/**
 * Maps items while absorbing per-item build failures.
 * Items that return `undefined` (or throw) are omitted from the result.
 */
function failSafeBuildAll<T, R>(
  code: MatterTransformErrorCode,
  items: readonly T[],
  fn: (item: T, index: number) => R | undefined,
  contextForItem?: (item: T, index: number) => FailSafeBuildContext
): R[] {
  const results: R[] = [];

  items.forEach((item, index) => {
    const context = contextForItem?.(item, index) ?? { index };
    const mapped = failSafeBuild(code, context, () => fn(item, index));
    if (mapped !== undefined) {
      results.push(mapped);
    }
  });

  return results;
}

export { failSafeBuild, failSafeBuildAll, logTransformError };
export type {
  MatterTransformErrorCode,
  FailSafeBuildContext,
  TransformErrorLogContext,
};

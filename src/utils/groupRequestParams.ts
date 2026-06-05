/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMGetGroupsRequestParams } from "../types/io/input";

type GroupQueryOptions = Pick<
  ESPRMGetGroupsRequestParams,
  | "withNodeList"
  | "withSubGroups"
  | "withNodeDetails"
  | "withFabricDetails"
  | "withMatterNodeList"
>;

/**
 * Maps SDK group query options to RainMaker API query parameter names.
 */
function parseGroupQueryParams(
  options: GroupQueryOptions = {}
): Record<string, unknown> {
  const params: Record<string, unknown> = {};

  if (options.withNodeList !== undefined) {
    params.node_list = options.withNodeList;
  }
  if (options.withSubGroups !== undefined) {
    params.sub_groups = options.withSubGroups;
  }
  if (options.withNodeDetails !== undefined) {
    params.node_details = options.withNodeDetails;
  }
  if (options.withFabricDetails !== undefined) {
    params.fabric_details = options.withFabricDetails;
  }
  if (options.withMatterNodeList !== undefined) {
    params.matter_node_list = options.withMatterNodeList;
  }

  return params;
}

/**
 * Builds the full query parameter set for GET /user/node_group requests,
 * including optional pagination and Matter fabric filters.
 */
function processGroupParams(
  request?: ESPRMGetGroupsRequestParams,
  nextId?: string
): Record<string, unknown> {
  return {
    ...parseGroupQueryParams(request),
    ...((request?.fabricOnly || request?.withFabricDetails) && {
      is_matter: true,
    }),
    ...(request?.resultCount !== undefined && {
      num_records: request.resultCount,
    }),
    ...(nextId !== undefined && { start_id: nextId }),
  };
}

export { GroupQueryOptions, parseGroupQueryParams, processGroupParams };

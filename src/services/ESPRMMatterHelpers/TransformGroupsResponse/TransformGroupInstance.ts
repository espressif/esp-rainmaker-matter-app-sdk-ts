/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  ESPRMGroup,
  transformGroupsResponse,
} from "@espressif/rainmaker-base-sdk";
import { ESPRMFabric } from "../../../ESPRMFabric";
import { toFabricData } from "./TransformFabrics";
import { toFabricInstance } from "./TransformFabricInstance";

function transformGroupInstance(
  rawGroup: Record<string, unknown>
): ESPRMGroup | ESPRMFabric {
  if (rawGroup.is_matter) {
    return toFabricInstance(rawGroup, toFabricData(rawGroup));
  }

  return new ESPRMGroup(transformGroupsResponse([rawGroup])[0]);
}

export { transformGroupInstance };

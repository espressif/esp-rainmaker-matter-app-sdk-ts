/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMFabric } from "../../../ESPRMFabric";
import { ESPRMFabricInterface } from "../../../types/fabric";
import { transformGroupNodes } from "../TransformMatterNodeDetails";

function toFabricInstance(
  rawGroup: Record<string, unknown>,
  transformed: ESPRMFabricInterface
): ESPRMFabric {
  const fabric = new ESPRMFabric({
    ...transformed,
    nodeDetails: undefined,
  });

  if (Array.isArray(rawGroup.node_details) && rawGroup.node_details.length > 0) {
    fabric.nodeDetails = transformGroupNodes(
      rawGroup.node_details as Record<string, unknown>[],
      (rawGroup.group_id as string) ?? fabric.id
    );
  }

  return fabric;
}

export { toFabricInstance };

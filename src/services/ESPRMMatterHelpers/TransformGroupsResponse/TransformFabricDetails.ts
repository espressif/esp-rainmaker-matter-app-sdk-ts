/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMFabricDetails } from "../../../types/fabric";

function toFabricDetails(
  fabricDetails?: Record<string, unknown>
): ESPRMFabricDetails | undefined {
  if (!fabricDetails) {
    return undefined;
  }

  return {
    rootCa: fabricDetails.root_ca as string,
    groupCatIdAdmin: fabricDetails.group_cat_id_admin as string,
    groupCatIdOperate: fabricDetails.group_cat_id_operate as string,
    matterUserId: fabricDetails.matter_user_id as string,
    userCatId: fabricDetails.user_cat_id as string,
    ipk: fabricDetails.ipk as string,
  };
}

export { toFabricDetails };

/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  MATTER_ACCESSORY_NODE_ID,
  matterAccessoryDeviceNodeDetails,
} from "./matterAccessoryDevice";

const MATTER_FABRIC_GROUP_ID = "NbpV5kqXxpLhpQbAyrUa9c";
const MATTER_FABRIC_ID = "157C225D56DB021D";

/** GET /user/node_group — Matter fabric group with pure Matter node. */
const matterFabricGroupResponse = {
  groups: [
    {
      group_id: MATTER_FABRIC_GROUP_ID,
      group_name: "Home",
      fabric_id: MATTER_FABRIC_ID,
      is_matter: true,
      type: "home",
      primary: false,
      mutually_exclusive: true,
      node_details: [matterAccessoryDeviceNodeDetails],
      total: 1,
      metadata: {
        group_name: "Home",
      },
    },
  ],
};

export {
  MATTER_FABRIC_GROUP_ID,
  MATTER_FABRIC_ID,
  matterFabricGroupResponse,
  MATTER_ACCESSORY_NODE_ID,
};

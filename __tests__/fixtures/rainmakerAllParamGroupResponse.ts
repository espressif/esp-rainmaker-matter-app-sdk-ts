/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

const RAINMAKER_GROUP_ID = "Qxv7kfCJizcjYCaGQFF2Mv";
const RAINMAKER_SUBGROUP_ID = "3NWmGUoV2vyRbryeHHdieb";
const GPIO_NODE_ID = "188B0EAEC834";
const LIGHT_NODE_ID = "EUmmWUhgqxzUVDEQk6B7Cj";

const gpioNodeDetails = {
  id: GPIO_NODE_ID,
  node_id: GPIO_NODE_ID,
  role: "primary",
  primary: true,
  cmd_resp: true,
  status: {
    connectivity: {
      connected: false,
      timestamp: 1779158928731,
    },
  },
  config: {
    attributes: [{ name: "cmd-resp", value: "1" }],
    config_version: "2020-03-20",
    devices: [
      {
        name: "GPIO-Device",
        type: "GPIO-Device",
        params: [
          {
            data_type: "string",
            name: "text",
            properties: ["read", "write"],
            type: "esp.param.text",
            ui_type: "esp.ui.text",
          },
          {
            data_type: "bool",
            name: "toggle",
            properties: ["read", "write"],
            type: "esp.param.toggle",
            ui_type: "esp.ui.toggle",
          },
          {
            bounds: { max: 5, min: 0, step: 1 },
            data_type: "int",
            name: "slider",
            properties: ["read", "write"],
            type: "esp.param.slider",
            ui_type: "esp.ui.slider",
          },
        ],
      },
    ],
    info: {
      fw_version: "1.0",
      model: "gpio",
      name: "ESP RainMaker Device",
      platform: "esp32c3",
      project_name: "gpio",
      type: "GPIO-Device",
    },
    node_id: GPIO_NODE_ID,
    services: [
      {
        name: "Local Control",
        params: [
          {
            data_type: "string",
            name: "POP",
            properties: ["read"],
            type: "esp.param.local_control_pop",
          },
          {
            data_type: "int",
            name: "Type",
            properties: ["read"],
            type: "esp.param.local_control_type",
          },
        ],
        type: "esp.service.local_control",
      },
    ],
  },
  params: {
    "GPIO-Device": {
      slider: 3,
      text: "text",
      toggle: false,
    },
    "Local Control": {
      POP: "fa58d4da",
      Type: 1,
    },
  },
  name: "ESP RainMaker Device",
  fw_version: "1.0",
  type: "GPIO-Device",
  model: "gpio",
};

const lightNodeDetails = {
  id: LIGHT_NODE_ID,
  node_id: LIGHT_NODE_ID,
  role: "primary",
  primary: true,
  cmd_resp: false,
  status: {
    connectivity: {
      connected: false,
      timestamp: 1778746968524,
    },
  },
  config: {
    attributes: [],
    devices: [
      {
        name: "Light2",
        params: [
          {
            data_type: "bool",
            default_value: true,
            name: "Power",
            primary: true,
            properties: ["read", "write"],
            type: "esp.param.power",
            ui_type: "esp.ui.toggle",
          },
          {
            bounds: { max: 100, min: 0, step: 1 },
            data_type: "int",
            default_value: 0,
            name: "Brightness",
            properties: ["read", "write"],
            type: "esp.param.brightness",
            ui_type: "esp.ui.slider",
          },
        ],
        primary: "Power",
        type: "esp.device.lightbulb",
      },
    ],
    info: {
      fw_version: "1.0.0",
      model: "esp32c3",
      name: "Node",
      platform: "ESP32C3",
      project_name: "no device params",
      type: "esp.node.example",
    },
    node_id: LIGHT_NODE_ID,
    services: [],
  },
  params: {
    Light2: {
      Brightness: 0,
      Power: true,
    },
  },
  name: "Node",
  fw_version: "1.0.0",
  type: "esp.node.example",
  model: "esp32c3",
};

/** GET /user/node_group — RainMaker group (`is_matter: false`) with sub_groups. */
const rainmakerAllParamGroupResponse = {
  groups: [
    {
      group_id: RAINMAKER_GROUP_ID,
      group_name: "All Param device",
      is_matter: false,
      type: "home",
      primary: true,
      mutually_exclusive: true,
      node_details: [gpioNodeDetails, lightNodeDetails],
      total: 2,
      sub_groups: [
        {
          group_id: RAINMAKER_SUBGROUP_ID,
          group_name: "Reading Room",
          is_matter: false,
          type: "room",
          primary: true,
          mutually_exclusive: true,
          parent_group_id: RAINMAKER_GROUP_ID,
          node_details: [gpioNodeDetails],
          total: 1,
        },
      ],
    },
  ],
};

export {
  RAINMAKER_GROUP_ID,
  RAINMAKER_SUBGROUP_ID,
  GPIO_NODE_ID,
  LIGHT_NODE_ID,
  gpioNodeDetails,
  lightNodeDetails,
  rainmakerAllParamGroupResponse,
};

/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Fixture derived from node-matter OnOff device tree (2-1779347112689).
 *
 * Matter tree → Rainmaker API shape:
 * - endpoint#0 RootNode     → metadata.Matter.endpoints["0x0"]
 * - endpoint#1 OnOffLight  → metadata.Matter.endpoints["0x1"]
 * - cluster id (hex)        → clusters.servers["0xNN"]
 * - attribute id (hex)      → attributes[] + live values in params
 */
const NODE_MATTER_ON_OFF_DEVICE_NODE_ID = "2-1779347112689";

/** Rainmaker `node_details` entry (no `config` — pure Matter path). */
const nodeMatterOnOffDeviceNodeDetails = {
  node_id: NODE_MATTER_ON_OFF_DEVICE_NODE_ID,
  node_type: "pure_matter",
  is_matter: true,
  matter_node_id: "2-1779347112689",
  metadata: {
    Matter: {
      deviceName: "node-matter OnOff-Device 2",
      deviceType: 256,
      isRainmaker: false,
      endpoints: {
        // Root endpoint#0 — RootNode (0x16)
        "0x0": {
          clusters: {
            servers: {
              "0x1f": {
                attributes: ["0x0", "0x1", "0x2", "0x3", "0x4"],
              },
              "0x28": {
                attributes: [
                  "0x12",
                  "0x0",
                  "0x1",
                  "0x2",
                  "0x3",
                  "0x4",
                  "0x5",
                  "0x6",
                  "0x7",
                  "0x8",
                  "0x9",
                  "0xa",
                  "0xe",
                  "0xf",
                  "0x13",
                  "0x15",
                  "0x16",
                ],
              },
              "0x30": {
                attributes: ["0x0", "0x1", "0x2", "0x3", "0x4"],
              },
              "0x33": {
                attributes: ["0x0", "0x1", "0x2", "0x3", "0x8"],
              },
              "0x3c": {
                attributes: ["0x0", "0x1", "0x2"],
              },
              "0x3e": {
                attributes: ["0x0", "0x1", "0x2", "0x3", "0x4", "0x5"],
              },
              "0x3f": {
                attributes: ["0x0", "0x1", "0x2", "0x3"],
              },
              "0x1d": {
                attributes: ["0x0", "0x1", "0x2", "0x3"],
              },
            },
          },
        },
        // Application endpoint#1 — OnOffLight (0x0100)
        "0x1": {
          clusters: {
            servers: {
              "0x3": {
                attributes: ["0x0", "0x1"],
              },
              "0x4": {
                attributes: ["0x0"],
              },
              "0x6": {
                attributes: ["0x0", "0x4000", "0x4001", "0x4002", "0x4003"],
              },
              "0x62": {
                attributes: ["0x1", "0x2"],
              },
              "0x1d": {
                attributes: ["0x0", "0x1", "0x2", "0x3"],
              },
            },
          },
        },
      },
    },
  },
  params: {
    "0x0": {
      "0x28": {
        "0x12": NODE_MATTER_ON_OFF_DEVICE_NODE_ID,
        "0x0": 19,
        "0x1": "matter-node.js",
        "0x2": 65521,
        "0x3": "node-matter OnOff-Device 2",
        "0x4": 32768,
        "0x5": "node-matter OnOff-Device 2",
        "0xf": "matterjs-2-1779347112689",
      },
    },
    "0x1": {
      "0x3": {
        "0x0": 0,
        "0x1": 0,
      },
      "0x4": {
        "0x0": { groupNames: true },
      },
      "0x6": {
        "0x0": false,
        "0x4000": false,
        "0x4001": 0,
        "0x4002": 0,
        "0x4003": null,
      },
      "0x62": {
        "0x1": 128,
      },
      "0x1d": {
        "0x0": { deviceType: 256, revision: 3 },
        "0x1": [3, 4, 6, 98, 29],
      },
    },
  },
};

export {
  NODE_MATTER_ON_OFF_DEVICE_NODE_ID,
  nodeMatterOnOffDeviceNodeDetails,
};

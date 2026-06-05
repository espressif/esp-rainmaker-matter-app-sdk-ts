/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMMatterNode } from "../../src/ESPRMMatterNode";
import { ESPRMMatterNodeType } from "../../src/utils/constants";
import { nodeMatterOnOffDeviceNodeDetails } from "../fixtures/nodeMatterOnOffDevice";
import "../../src/methods/ESPRMMatterNode";

describe("[Unit Test]: ESPRMMatterNode metadata and cluster helpers", () => {
  const matterNode = ESPRMMatterNode.fromMatterMetaData(
    nodeMatterOnOffDeviceNodeDetails
  );

  test("getMatterMetadata returns metadata.Matter payload", async () => {
    const metadata = await matterNode.getMatterMetadata();

    expect(metadata).toEqual(nodeMatterOnOffDeviceNodeDetails.metadata.Matter);
    expect(metadata?.isRainmaker).toBe(false);
  });

  test("parses pure Matter node type from metadata flag", () => {
    expect(matterNode.nodeType).toBe(ESPRMMatterNodeType.pureMatter);
  });

  test("hasCluster detects OnOff cluster on any endpoint", async () => {
    const hasOnOff = await matterNode.hasCluster(6);

    expect(hasOnOff).toBe(true);
  });

  test("hasCluster supports endpoint-scoped lookup", async () => {
    const hasOnOffOnEndpoint1 = await matterNode.hasCluster(
      1,
      6
    );
    const hasOnOffOnEndpoint0 = await matterNode.hasCluster(
      0,
      6
    );

    expect(hasOnOffOnEndpoint1).toBe(true);
    expect(hasOnOffOnEndpoint0).toBe(false);
  });

  test("getEndpointWithCluster returns the application endpoint", async () => {
    const endpoint = await matterNode.getEndpointWithCluster(6);

    expect(endpoint).toBe(1);
  });

  test("getServerClusters returns all unique server clusters when no endpoint is given", async () => {
    const serverClusters = await matterNode.getServerClusters();

    expect(serverClusters).toEqual(
      expect.arrayContaining([
        6,
        40, // Basic Information cluster
      ])
    );
  });

  test("getServerClusters returns endpoint-scoped clusters", async () => {
    const endpoint1Clusters = await matterNode.getServerClusters(1);

    expect(endpoint1Clusters).toEqual(
      expect.arrayContaining([6])
    );
  });
});

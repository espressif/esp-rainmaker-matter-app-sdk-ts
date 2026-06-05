/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  buildESPRMMatterNodeDevices,
  buildNodeConfig,
  buildESPRMMatterNodeServices,
} from "../../src/services/ESPRMMatterHelpers/TransformMatterNodeDetails";
import * as MatterParamCommon from "../../src/services/ESPRMMatterHelpers/TransformMatterNodeDetails/MatterParamCommon";
import * as TransformDevice from "../../src/services/ESPRMMatterHelpers/TransformMatterNodeDetails/TransformDevice";
import * as TransformService from "../../src/services/ESPRMMatterHelpers/TransformMatterNodeDetails/TransformService";
import {
  MatterMetadataServiceName,
  MatterMetadataServiceType,
  MatterParamDataType,
  MatterParamUiType,
  MatterTransformErrorCodes,
} from "../../src/utils/constants";
import { matterTransformErrorMessages } from "../../src/utils/error/errorMessages";
import { matterAccessoryDeviceNodeDetails } from "../fixtures/matterAccessoryDevice";
import { nodeMatterOnOffDeviceNodeDetails } from "../fixtures/nodeMatterOnOffDevice";
import {
  asMatterDevice,
  asMatterServiceParams,
  logTransformedMatterNode,
} from "./transformMatterNodeDetails.helpers";
import { setClusterConfig } from "../../src/config/clusterRegistry";
import { rvcClusterConfig } from "../fixtures/rvcClusterConfig";

const ENDPOINT_1_NAME = "0x1";
const MATTER_DEVICE_TYPE = "matter:256";

function findEndpoint1Device<T extends { name: string }>(devices: T[]): T | undefined {
  return devices.find((device) => device.name === ENDPOINT_1_NAME);
}

describe("[Unit Test]: TransformMatterNodeDetails — node-matter OnOff device", () => {
  const matterMeta = nodeMatterOnOffDeviceNodeDetails.metadata.Matter;

  test("logs full transformed nodeConfig to console (example output)", () => {
    const transformed = logTransformedMatterNode(
      "node-matter OnOff",
      nodeMatterOnOffDeviceNodeDetails
    );
    expect(transformed.nodeConfig).toBeDefined();
  });

  test("maps endpoint 1 OnOff cluster to param shell without cloud param values", () => {
    const nodeConfig = buildNodeConfig(matterMeta);
    const endpoint1 = asMatterDevice(findEndpoint1Device(nodeConfig!.devices));

    expect(endpoint1).toBeDefined();
    expect(endpoint1.name).toBe(ENDPOINT_1_NAME);
    expect(endpoint1.type).toBe(MATTER_DEVICE_TYPE);
    expect(endpoint1.params).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: "server:0x6", name: "" }),
      ])
    );

    const onOffParam = endpoint1.params!.find((p) => p.type === "server:0x6");
    expect(onOffParam?.value).toBeUndefined();
  });

  test("maps root endpoint 0 utility clusters to node services (not devices)", () => {
    const nodeConfig = buildNodeConfig(matterMeta);

    expect(nodeConfig!.devices).toHaveLength(1);
    expect(nodeConfig!.devices[0]).toEqual(
      expect.objectContaining({
        type: MATTER_DEVICE_TYPE,
        name: ENDPOINT_1_NAME,
      })
    );

    expect(nodeConfig!.services).toHaveLength(1);
    const metadataService = nodeConfig!.services![0];
    expect(metadataService.name).toBe(MatterMetadataServiceName);
    expect(metadataService.type).toBe(MatterMetadataServiceType);
    expect(
      asMatterServiceParams(metadataService.params)
        .map((p) => p.clusterId)
        .filter((id): id is number => id !== undefined)
        .sort((a, b) => a - b)
    ).toEqual([29, 31, 40, 48, 51, 60, 62, 63]);
  });

  test("mapMatterNodeData sets node info from basicInformation", () => {
    const transformed = logTransformedMatterNode(
      "node-matter OnOff (info check)",
      nodeMatterOnOffDeviceNodeDetails
    );

    expect(transformed.id).toBe("2-1779347112689");
    expect(transformed.nodeConfig?.info).toEqual({
      name: "node-matter OnOff-Device 2",
      type: "pure_matter",
      model: "256",
      firmwareVersion: "",
    });
    expect(transformed.nodeConfig?.devices).toHaveLength(1);
    expect(transformed.nodeConfig?.services).toHaveLength(1);
  });
});

describe("[Unit Test]: buildESPRMMatterNodeDevices (direct)", () => {
  test("returns empty array when endpoints are missing", () => {
    expect(buildESPRMMatterNodeDevices({ deviceName: "No endpoints" })).toEqual([]);
  });

  test("skips root endpoint 0 — only application endpoints become devices", () => {
    const devices = buildESPRMMatterNodeDevices(
      matterAccessoryDeviceNodeDetails.metadata.Matter
    );

    expect(devices).toHaveLength(1);
    expect(devices.map((d) => d.type)).toEqual([MATTER_DEVICE_TYPE]);
  });

  test("maps endpoint name/displayName and matter device type", () => {
    const devices = buildESPRMMatterNodeDevices(
      matterAccessoryDeviceNodeDetails.metadata.Matter
    );
    const endpoint1 = findEndpoint1Device(devices)!;

    expect(endpoint1.name).toBe(ENDPOINT_1_NAME);
    expect(endpoint1.displayName).toBe("Matter Accessory");
    expect(endpoint1.type).toBe(MATTER_DEVICE_TYPE);
  });

  test("leaves param values undefined until Matter read or subscription", () => {
    const matterMeta = nodeMatterOnOffDeviceNodeDetails.metadata.Matter;

    const devices = buildESPRMMatterNodeDevices(matterMeta);
    const endpoint1 = findEndpoint1Device(devices)!;
    const onOffParam = endpoint1.params?.find((p) => p.type === "server:0x6");

    expect(onOffParam?.value).toBeUndefined();
  });

  test("builds services from root endpoint 0 metadata clusters", () => {
    const services = buildESPRMMatterNodeServices(
      matterAccessoryDeviceNodeDetails.metadata.Matter
    );

    expect(services).toHaveLength(1);
    expect(services[0].name).toBe(MatterMetadataServiceName);
    expect(services[0].type).toBe(MatterMetadataServiceType);
    expect(
      asMatterServiceParams(services[0].params)
        .map((p) => p.clusterId)
        .sort((a, b) => (a ?? 0) - (b ?? 0))
    ).toEqual([29, 31, 40, 48, 51, 60, 62, 63]);
    expect(asMatterServiceParams(services[0].params)[0]).toEqual(
      expect.objectContaining({
        serviceName: MatterMetadataServiceName,
        type: "server:0x1d",
        name: "",
      })
    );
  });

  test("returns empty services when root endpoint is missing", () => {
    expect(
      buildESPRMMatterNodeServices({ deviceName: "No endpoints" })
    ).toEqual([]);
  });

  test("matches devices produced by buildNodeConfig", () => {
    const matterMeta = nodeMatterOnOffDeviceNodeDetails.metadata.Matter;

    const direct = buildESPRMMatterNodeDevices(matterMeta);
    const viaConfig = buildNodeConfig(matterMeta)!.devices;

    expect(direct).toEqual(viaConfig);
  });
});

describe("[Unit Test]: TransformMatterNodeDetails — Matter Accessory (API node_details)", () => {
  const matterMeta = matterAccessoryDeviceNodeDetails.metadata.Matter;

  test("logs full transformed nodeConfig to console (attributes: null)", () => {
    const transformed = logTransformedMatterNode(
      "Matter Accessory UE47wrjdFfFDJnVsiqGkrv",
      matterAccessoryDeviceNodeDetails
    );
    expect(transformed.nodeConfig).toBeDefined();
  });

  test("builds one application device and one metadata service", () => {
    const nodeConfig = buildNodeConfig(matterMeta);
    expect(nodeConfig?.devices).toHaveLength(1);
    expect(nodeConfig?.services).toHaveLength(1);

    const light = asMatterDevice(findEndpoint1Device(nodeConfig!.devices));
    const metadataService = nodeConfig!.services![0];

    const metadataParams = asMatterServiceParams(metadataService.params);

    expect(
      metadataParams
        .map((p) => p.clusterId)
        .sort((a, b) => (a ?? 0) - (b ?? 0))
    ).toEqual([29, 31, 40, 48, 51, 60, 62, 63]);
    expect(
      light.params
        ?.map((p) => (p as { clusterId?: number }).clusterId)
        .sort((a, b) => (a ?? 0) - (b ?? 0))
    ).toEqual([3, 4, 6, 29, 98]);

    for (const param of [...metadataParams, ...(light.params ?? [])]) {
      expect(param.value).toBeUndefined();
    }
  });

  test("maps API node_details fields (role, connectivity, pure_matter)", () => {
    const transformed = logTransformedMatterNode(
      "Matter Accessory (fields check)",
      matterAccessoryDeviceNodeDetails
    );

    expect(transformed.id).toBe("UE47wrjdFfFDJnVsiqGkrv");
    expect(transformed.role).toBe("secondary");
    expect(transformed.primary).toBe(false);
    expect(transformed.node_type).toBe("pure_matter");
    expect(transformed.status?.connectivity?.connected).toBe(false);
    expect(transformed.nodeConfig?.info).toEqual({
      name: "Matter Accessory",
      type: "pure_matter",
      model: "256",
      firmwareVersion: "0",
    });
  });

  test("creates cluster params with type as cluster id", () => {
    const nodeConfig = buildNodeConfig(matterMeta);
    const onOff = asMatterDevice(findEndpoint1Device(nodeConfig!.devices))
      .params?.find((p) => p.type === "server:0x6");

    expect(onOff).toEqual(
      expect.objectContaining({
        type: "server:0x6",
        name: "",
        deviceName: "0x1",
        clusterType: "server",
        clusterId: 6,
        endpointId: 1,
        value: undefined,
      })
    );
  });
});

describe("[Unit Test]: TransformMatterNodeDetails — partial failure isolation", () => {
  let warnSpy: jest.SpyInstance;

  beforeEach(() => {
    warnSpy = jest.spyOn(console, "warn").mockImplementation(() => undefined);
  });

  afterEach(() => {
    warnSpy.mockRestore();
    jest.restoreAllMocks();
  });

  test("skips a failing cluster param without affecting sibling params", () => {
    const matterMeta = matterAccessoryDeviceNodeDetails.metadata.Matter;
    const clusterTypeSpy = jest
      .spyOn(MatterParamCommon, "clusterType")
      .mockImplementation((clusterId, side) => {
        if (clusterId === 6) {
          throw new Error("simulated OnOff cluster failure");
        }
        return `${side}:${clusterId.toString(16)}`;
      });

    const devices = buildESPRMMatterNodeDevices(matterMeta);
    const endpoint1 = findEndpoint1Device(devices)!;

    expect(endpoint1.params?.some((p) => p.type.includes("0x6"))).toBe(false);
    expect(endpoint1.params?.length).toBeGreaterThan(0);
    expect(warnSpy).toHaveBeenCalledWith(
      matterTransformErrorMessages.DEVICE_PARAM_TRANSFORM_FAILURE,
      expect.objectContaining({
        code: MatterTransformErrorCodes.DEVICE_PARAM_TRANSFORM_FAILURE,
        clusterKey: expect.any(String),
        reason: "simulated OnOff cluster failure",
      })
    );

    clusterTypeSpy.mockRestore();
  });

  test("buildNodeConfig still returns services when device transform fails", () => {
    const matterMeta = matterAccessoryDeviceNodeDetails.metadata.Matter;
    jest
      .spyOn(TransformDevice, "buildESPRMMatterNodeDevices")
      .mockImplementation(() => {
        throw new Error("simulated device transform failure");
      });

    const nodeConfig = buildNodeConfig(matterMeta);

    expect(nodeConfig?.devices).toEqual([]);
    expect(nodeConfig?.services).toHaveLength(1);
    expect(nodeConfig?.services![0].name).toBe(MatterMetadataServiceName);
    expect(warnSpy).toHaveBeenCalledWith(
      matterTransformErrorMessages.NODE_CONFIG_DEVICES_TRANSFORM_FAILURE,
      expect.objectContaining({
        code: MatterTransformErrorCodes.NODE_CONFIG_DEVICES_TRANSFORM_FAILURE,
        reason: "simulated device transform failure",
      })
    );
  });

  test("buildNodeConfig still returns devices when service transform fails", () => {
    const matterMeta = matterAccessoryDeviceNodeDetails.metadata.Matter;
    jest
      .spyOn(TransformService, "buildESPRMMatterNodeServices")
      .mockImplementation(() => {
        throw new Error("simulated service transform failure");
      });

    const nodeConfig = buildNodeConfig(matterMeta);

    expect(nodeConfig?.devices).toHaveLength(1);
    expect(nodeConfig?.services).toEqual([]);
    expect(warnSpy).toHaveBeenCalledWith(
      matterTransformErrorMessages.NODE_CONFIG_SERVICES_TRANSFORM_FAILURE,
      expect.objectContaining({
        code: MatterTransformErrorCodes.NODE_CONFIG_SERVICES_TRANSFORM_FAILURE,
        reason: "simulated service transform failure",
      })
    );
  });
});

describe("[Unit Test]: TransformMatterNodeDetails — RVC Run Mode cluster (0x54)", () => {
  beforeAll(() => {
    setClusterConfig(rvcClusterConfig);
  });

  const rvcMatterMeta = {
    deviceName: "RVC Robot",
    deviceType: 256,
    endpoints: {
      "0x1": {
        clusters: {
          servers: {
            "0x54": {
              attributes: ["0x0", "0x1", "0xfffc", "0xfffd", "0xfff8", "0xfff9", "0xfffb"],
            },
          },
        },
      },
    },
  };

  test("compiles RVC Run Mode cluster into dropdown runMode param from registry defaults", () => {
    const nodeConfig = buildNodeConfig(rvcMatterMeta);
    const endpoint1 = asMatterDevice(findEndpoint1Device(nodeConfig!.devices));

    expect(endpoint1.params).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: "runMode",
          type: "server:0x54",
          uiType: MatterParamUiType.DROPDOWN,
          dataType: MatterParamDataType.STRING,
          value: "idle",
          validStrings: ["idle", "cleaning", "mapping"],
          matterAttributeId: 1,
        }),
      ])
    );

    const runModeParam = endpoint1.params!.find(
      (param) => param.name === "runMode",
    ) as
      | { bounds?: Record<string, unknown>; resolver?: { encodeValue: unknown } }
      | undefined;
    expect(runModeParam?.resolver?.encodeValue).toEqual(expect.any(Function));
    expect(runModeParam?.bounds).toEqual(
      expect.objectContaining({
        validStrings: ["idle", "cleaning", "mapping"],
        labels: {
          idle: "Idle",
          cleaning: "Cleaning",
          mapping: "Mapping",
        },
        rawModes: {
          idle: 0,
          cleaning: 1,
          mapping: 2,
        },
      })
    );
  });
});

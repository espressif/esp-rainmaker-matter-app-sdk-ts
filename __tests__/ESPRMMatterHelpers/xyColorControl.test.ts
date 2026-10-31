/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMMatterDeviceParam } from "../../src/ESPRMMatterDeviceParam";
import { ESPRMMatterNode } from "../../src/ESPRMMatterNode";
import { executeMatterControl } from "../../src/services/ESPMatterTransport";
import { clearXyColorStateMemory } from "../../src/services/ESPRMMatterHelpers/XyColorControl";
import { buildClusterParams } from "../../src/services/ESPRMMatterHelpers/TransformMatterNodeDetails/buildClusterParams";
import {
  clearClusterConfig,
  setClusterConfig,
} from "../../src/config/clusterRegistry";
import type { ClusterConfigMap } from "../../src/config/cluster.types";
import {
  hueSaturationToMatterXy,
  matterXyToHueSaturation,
  MATTER_XY_SCALE,
} from "../../src/utils/colorXy";
import { MatterClusterSide } from "../../src/utils/constants";
import { nodeMatterOnOffDeviceNodeDetails } from "../fixtures/nodeMatterOnOffDevice";

import "../../src/methods/ESPRMMatterDeviceParam/GetValue";
import "../../src/methods/ESPRMMatterDeviceParam/SetValue";

jest.mock("../../src/services/ESPMatterTransport", () => ({
  ...jest.requireActual("../../src/services/ESPMatterTransport"),
  executeMatterControl: jest.fn(),
}));

const mockedExecuteMatterControl = executeMatterControl as jest.MockedFunction<
  typeof executeMatterControl
>;

const NOOP_RESOLVER = {
  decodeOptions: () => [],
  decodeValue: (raw: unknown) => String(raw ?? 0),
  encodeValue: () => null,
};

const REGISTRY: ClusterConfigMap = {
  "0x300": {
    clusterId: 768,
    name: "ColorControl",
    params: [
      {
        name: "Hue",
        type: "esp.param.hue",
        valueAttribute: 0,
        optionsAttribute: -1,
        uiType: "esp.ui.hue-slider",
        dataType: "int",
        writeAsCommand: true,
        matterCommandId: 0,
        xyColorComponent: "hue",
        resolver: NOOP_RESOLVER,
      },
      {
        name: "Saturation",
        type: "esp.param.saturation",
        valueAttribute: 1,
        optionsAttribute: -1,
        uiType: "esp.ui.slider",
        dataType: "int",
        writeAsCommand: true,
        matterCommandId: 3,
        xyColorComponent: "saturation",
        resolver: NOOP_RESOLVER,
      },
      {
        name: "CCT",
        type: "esp.param.cct",
        valueAttribute: 7,
        optionsAttribute: 7,
        uiType: "esp.ui.cct-slider",
        dataType: "int",
        writeAsCommand: true,
        matterCommandId: 10,
        resolver: NOOP_RESOLVER,
      },
    ],
  },
};

/** Red primary on the Matter wire (sRGB red ≈ CIE xy 0.640/0.330). */
const RED = hueSaturationToMatterXy(0, 100);

/** Unpacks (x, y) wire coords from a captured MoveToColor invoke payload. */
function invokedXy(payload: Record<string, unknown>): { x: number; y: number } {
  const fields = payload.value as Array<{ data: { value: number } }>;
  return { x: fields[0].data.value, y: fields[1].data.value };
}

/** A promise the test resolves by hand, to hold a transport call in flight. */
function deferred<T>(): { promise: Promise<T>; resolve: (value: T) => void } {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

/** Lets already-settled promise reactions run without advancing timers. */
const flushMicrotasks = () => new Promise<void>((r) => setImmediate(r));

describe("[Unit Test]: XY-compound color backing", () => {
  beforeEach(() => {
    setClusterConfig(REGISTRY);
    clearXyColorStateMemory();
    mockedExecuteMatterControl.mockReset();
  });

  afterEach(() => {
    clearClusterConfig();
    clearXyColorStateMemory();
  });

  describe("buildClusterParams attribute gating", () => {
    test("XY-only endpoint compiles Hue/Saturation XY-backed and keeps CCT", () => {
      const params = buildClusterParams(
        768,
        MatterClusterSide.SERVER,
        1,
        "0x1",
        [0x3, 0x4, 0x7]
      );
      const names = params.map((p) => p.name);
      expect(names).toEqual(["Hue", "Saturation", "CCT"]);
      const hue = params.find((p) => p.name === "Hue")!;
      expect(hue.xyColorComponent).toBe("hue");
      expect(hue.matterAttributeId).toBeUndefined();
      expect(hue.writeAsCommand).toBeUndefined();
      expect(hue.matterCommandId).toBeUndefined();
      expect(hue.resolver).toBeUndefined();
      const cct = params.find((p) => p.name === "CCT")!;
      expect(cct.xyColorComponent).toBeUndefined();
      expect(cct.matterCommandId).toBe(10);
    });

    test("drops params whose attribute is not advertised (CCT-only light)", () => {
      const params = buildClusterParams(
        768,
        MatterClusterSide.SERVER,
        1,
        "0x1",
        [0x7]
      );
      expect(params.map((p) => p.name)).toEqual(["CCT"]);
    });

    test("mixed HS+XY firmware keeps the HS backing", () => {
      const params = buildClusterParams(
        768,
        MatterClusterSide.SERVER,
        1,
        "0x1",
        [0x0, 0x1, 0x3, 0x4]
      );
      const hue = params.find((p) => p.name === "Hue")!;
      expect(hue.xyColorComponent).toBeUndefined();
      expect(hue.matterCommandId).toBe(0);
      expect(hue.resolver).toBe(NOOP_RESOLVER);
    });

    test("fails open with no attribute list (classic legacy behavior)", () => {
      const params = buildClusterParams(768, MatterClusterSide.SERVER, 1, "0x1");
      expect(params.map((p) => p.name)).toEqual(["Hue", "Saturation", "CCT"]);
      expect(params.every((p) => p.xyColorComponent === undefined)).toBe(true);
    });
  });

  describe("XY-backed param control", () => {
    const matterNodeId =
      nodeMatterOnOffDeviceNodeDetails.matter_node_id as string;
    let node: ESPRMMatterNode;
    let hueParam: ESPRMMatterDeviceParam;
    let saturationParam: ESPRMMatterDeviceParam;

    beforeEach(() => {
      node = ESPRMMatterNode.fromMatterMetaData(
        nodeMatterOnOffDeviceNodeDetails
      );
      const makeParam = (
        name: string,
        xyColorComponent: "hue" | "saturation"
      ) =>
        new ESPRMMatterDeviceParam(
          {
            name,
            type: "server:0x300",
            deviceName: "0x1",
            properties: ["read", "write"],
            dataType: "int",
            value: undefined,
            endpointId: 1,
            clusterId: 768,
            xyColorComponent,
          },
          node
        );
      hueParam = makeParam("Hue", "hue");
      saturationParam = makeParam("Saturation", "saturation");
      const device = node.nodeConfig?.devices?.[0];
      device?.params?.push(hueParam, saturationParam);
    });

    test("hue write invokes MoveToColor with the sibling's current saturation", async () => {
      saturationParam.value = "50";
      mockedExecuteMatterControl.mockResolvedValue({
        status: "success",
        description: "ok",
      });

      await hueParam.setValue(120);

      expect(mockedExecuteMatterControl).toHaveBeenCalledTimes(1);
      const [calledNode, request] = mockedExecuteMatterControl.mock.calls[0];
      expect(calledNode).toBe(node);
      expect(request).toMatchObject({
        operation: "invoke",
        matterNodeId,
        endpointId: 1,
        clusterId: 768,
        commandId: 7,
      });
      const expected = hueSaturationToMatterXy(120, 50);
      const { x, y } = invokedXy(
        request.invokePayload as Record<string, unknown>
      );
      expect(x).toBe(expected.x);
      expect(y).toBe(expected.y);
      // Both components reflected without waiting for the device report.
      expect(hueParam.value).toBe(120);
      expect(saturationParam.value).toBe("50");
    });

    test("write with no known state falls back to the default saturation", async () => {
      mockedExecuteMatterControl.mockResolvedValue({
        status: "success",
        description: "ok",
      });

      await hueParam.setValue(240);

      // Hue 240 at the default 100% saturation is the blue primary.
      const request = mockedExecuteMatterControl.mock.calls[0][1];
      const { x, y } = invokedXy(
        request.invokePayload as Record<string, unknown>
      );
      expect(Math.abs(x / MATTER_XY_SCALE - 0.15)).toBeLessThan(0.005);
      expect(Math.abs(y / MATTER_XY_SCALE - 0.06)).toBeLessThan(0.005);
    });

    test("getValue reads the pair and reflects both components", async () => {
      mockedExecuteMatterControl.mockImplementation(
        async (_node, request) => ({
          value:
            (request as { attributeId?: number }).attributeId === 3
              ? RED.x
              : RED.y,
        })
      );

      const result = await hueParam.getValue();

      expect(result).toBe(hueParam);
      expect(mockedExecuteMatterControl).toHaveBeenCalledTimes(2);
      expect(hueParam.value).toBe("0");
      expect(saturationParam.value).toBe("100");
    });

    test("failed MoveToColor rejects and leaves params untouched", async () => {
      mockedExecuteMatterControl.mockRejectedValue(new Error("unreachable"));

      await expect(saturationParam.setValue(40)).rejects.toThrow(
        "unreachable"
      );
      expect(saturationParam.value).toBeUndefined();
    });

    test("back-to-back hue then saturation writes compose instead of reverting", async () => {
      const firstInvoke = deferred<{ status: string; description: string }>();
      mockedExecuteMatterControl
        .mockReturnValueOnce(firstInvoke.promise)
        .mockResolvedValue({ status: "success", description: "ok" });

      // Two sliders dragged in quick succession: the saturation write lands
      // while the hue MoveToColor is still in flight.
      const hueWrite = hueParam.setValue(120);
      const saturationWrite = saturationParam.setValue(30);
      await flushMicrotasks();

      // The second invoke waits for the first to settle.
      expect(mockedExecuteMatterControl).toHaveBeenCalledTimes(1);
      firstInvoke.resolve({ status: "success", description: "ok" });
      await Promise.all([hueWrite, saturationWrite]);

      expect(mockedExecuteMatterControl).toHaveBeenCalledTimes(2);
      const expected = hueSaturationToMatterXy(120, 30);
      const { x, y } = invokedXy(
        mockedExecuteMatterControl.mock.calls[1][1]
          .invokePayload as Record<string, unknown>
      );
      expect(x).toBe(expected.x);
      expect(y).toBe(expected.y);
    });

    test("a failed write does not block the next queued write", async () => {
      mockedExecuteMatterControl
        .mockRejectedValueOnce(new Error("unreachable"))
        .mockResolvedValue({ status: "success", description: "ok" });

      const failing = hueParam.setValue(120);
      const following = saturationParam.setValue(30);

      await expect(failing).rejects.toThrow("unreachable");
      await expect(following).resolves.toBeDefined();
      expect(mockedExecuteMatterControl).toHaveBeenCalledTimes(2);
    });

    test("a write issued during an in-flight read waits for the read's pair", async () => {
      const slowRead = deferred<{ value: number }>();
      mockedExecuteMatterControl.mockImplementation(async (_node, request) => {
        const { operation, attributeId } = request as {
          operation: string;
          attributeId?: number;
        };
        if (operation === "invoke") {
          return { status: "success", description: "ok" };
        }
        return attributeId === 3 ? slowRead.promise : { value: RED.y };
      });

      // Read issued first (stale pair on the device), write issued second.
      const read = hueParam.getValue();
      const write = saturationParam.setValue(30);
      await flushMicrotasks();

      // The write is queued behind the read, so only the two reads went out.
      expect(mockedExecuteMatterControl).toHaveBeenCalledTimes(2);
      slowRead.resolve({ value: RED.x });
      await Promise.all([read, write]);

      // Write ran with the read's pair as its sibling source (hue 0 = red).
      const expected = hueSaturationToMatterXy(0, 30);
      const invoke = mockedExecuteMatterControl.mock.calls.find(
        ([, request]) => (request as { operation: string }).operation === "invoke"
      )!;
      const { x, y } = invokedXy(
        invoke[1].invokePayload as Record<string, unknown>
      );
      expect(x).toBe(expected.x);
      expect(y).toBe(expected.y);
      expect(hueParam.value).toBe("0");
    });

    test("a color set by another controller is kept by the next write", async () => {
      mockedExecuteMatterControl.mockResolvedValue({
        status: "success",
        description: "ok",
      });
      await hueParam.setValue(0); // red at the default 100%

      // Another controller sets blue at 50%; its report lands on the params.
      hueParam.value = "240";
      saturationParam.value = "50";
      await hueParam.setValue(120);

      const expected = hueSaturationToMatterXy(120, 50);
      const { x, y } = invokedXy(
        mockedExecuteMatterControl.mock.calls[1][1]
          .invokePayload as Record<string, unknown>
      );
      expect(x).toBe(expected.x);
      expect(y).toBe(expected.y);
    });

    test("endpoints on different nodes do not share state", async () => {
      mockedExecuteMatterControl.mockResolvedValue({
        status: "success",
        description: "ok",
      });
      await hueParam.setValue(120); // cache now holds hue 120 / sat 100

      const otherNode = ESPRMMatterNode.fromMatterMetaData(
        nodeMatterOnOffDeviceNodeDetails
      );
      const otherSaturation = new ESPRMMatterDeviceParam(
        {
          name: "Saturation",
          type: "server:0x300",
          deviceName: "0x1",
          properties: ["read", "write"],
          dataType: "int",
          value: undefined,
          endpointId: 1,
          clusterId: 768,
          xyColorComponent: "saturation",
        },
        otherNode
      );
      otherNode.nodeConfig?.devices?.[0]?.params?.push(otherSaturation);

      await otherSaturation.setValue(30);

      // No cached pair and no hue sibling on the other node: default hue.
      const expected = hueSaturationToMatterXy(0, 30);
      const { x, y } = invokedXy(
        mockedExecuteMatterControl.mock.calls[1][1]
          .invokePayload as Record<string, unknown>
      );
      expect(x).toBe(expected.x);
      expect(y).toBe(expected.y);
    });
  });

  describe("colorXy conversions", () => {
    test("round-trips the sRGB primaries", () => {
      for (const [hue, saturation] of [
        [0, 100],
        [120, 100],
        [240, 100],
      ]) {
        const { x, y } = hueSaturationToMatterXy(hue, saturation);
        expect(matterXyToHueSaturation(x, y)).toEqual({ hue, saturation });
      }
    });

    test("never emits NaN for non-finite wire values", () => {
      for (const bad of [NaN, Infinity, -Infinity]) {
        expect(matterXyToHueSaturation(bad, RED.y)).toEqual({
          hue: 0,
          saturation: 0,
        });
        expect(matterXyToHueSaturation(RED.x, bad)).toEqual({
          hue: 0,
          saturation: 0,
        });
      }
      expect(
        matterXyToHueSaturation(
          "garbage" as unknown as number,
          undefined as unknown as number
        )
      ).toEqual({ hue: 0, saturation: 0 });
    });

    test("maps non-finite hue/saturation to the D65 white point", () => {
      const white = {
        x: Math.round(0.3127 * MATTER_XY_SCALE),
        y: Math.round(0.329 * MATTER_XY_SCALE),
      };
      for (const bad of [NaN, Infinity, -Infinity]) {
        expect(hueSaturationToMatterXy(bad, 100)).toEqual(white);
        expect(hueSaturationToMatterXy(0, bad)).toEqual(white);
      }
    });
  });
});

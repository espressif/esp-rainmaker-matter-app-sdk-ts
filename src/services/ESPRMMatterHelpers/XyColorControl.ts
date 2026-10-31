/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * XY-compound color backing for hue/saturation params on XY-only lights
 * (adapted to this SDK's inline-param model).
 *
 * A hue or saturation VALUE is a function of the (CurrentX, CurrentY) pair —
 * decoding a single attribute report is meaningless on its own — and a WRITE
 * needs the sibling component's current value to build the (X, Y) pair
 * `MoveToColor` requires. Registry resolvers are stateless `(rawValue) →
 * value` hooks with no node/endpoint identity, so the cross-attribute state
 * lives here instead, per `(node instance, endpointId)`.
 *
 * Lifetime: the cache is weakly keyed by the {@link ESPRMMatterNode} object
 * the app holds (params already reference their node through a `WeakRef`), so
 * it is collected together with the node — dropping a node, removing it from
 * a fabric or switching fabrics needs no SDK-side eviction hook. Two node
 * instances for the same physical node keep independent caches; writes take
 * hue and saturation from the sibling params first and use the cache only
 * when a param has no value.
 *
 * Ordering: reads and writes on one endpoint are serialised through a
 * per-endpoint queue. A write derives its pair from the state as it stands
 * when the write actually runs, so two sliders (hue, then saturation) dragged
 * in quick succession compose instead of the second `MoveToColor` reverting
 * the first.
 *
 * Consumed by {@link ESPRMMatterDeviceParam.setValue} (`MoveToColor` invoke
 * from the edited component plus the sibling's current value) and
 * {@link ESPRMMatterDeviceParam.getValue} (pair read). Subscription-report
 * pairing stays with the consumer that routes reports — this SDK's
 * subscription channel is node-blind, so apps that re-route raw
 * `cluster_768_attr_3/4` frames pair them with {@link matterXyToHueSaturation}.
 */

import type { ESPRMMatterNode } from "../../ESPRMMatterNode";
import type { ESPRMMatterDeviceParam } from "../../ESPRMMatterDeviceParam";
import { executeMatterControl } from "../ESPMatterTransport";
import {
  MatterControlOperations,
  MatterXyColorControl,
} from "../../utils/constants";
import {
  hueSaturationToMatterXy,
  matterXyToHueSaturation,
} from "../../utils/colorXy";

interface XyColorState {
  /** Last known CurrentX/CurrentY wire values (from reads or writes). */
  rawX?: number;
  rawY?: number;
  /** Tail of the endpoint's operation queue; never rejects. */
  queue: Promise<unknown>;
}

/**
 * Per-node endpoint state. Weakly keyed so an entry lives exactly as long as
 * the node object; the inner map is bounded by the node's endpoint count.
 */
let xyStateByNode = new WeakMap<ESPRMMatterNode, Map<number, XyColorState>>();

function stateFor(node: ESPRMMatterNode, endpointId: number): XyColorState {
  let byEndpoint = xyStateByNode.get(node);
  if (!byEndpoint) {
    byEndpoint = new Map();
    xyStateByNode.set(node, byEndpoint);
  }
  let state = byEndpoint.get(endpointId);
  if (!state) {
    state = { queue: Promise.resolve() };
    byEndpoint.set(endpointId, state);
  }
  return state;
}

/**
 * Drops all cached XY color state for every node. Not required for normal
 * operation (entries follow their node's lifetime); useful in tests and when
 * an app wants a hard reset, e.g. on logout.
 */
export function clearXyColorStateMemory(): void {
  xyStateByNode = new WeakMap();
}

/**
 * Runs `task` once every earlier read/write queued on the endpoint has
 * settled, and makes later operations wait for it in turn. A failed task does
 * not block the queue.
 */
function serializeOnEndpoint<T>(
  state: XyColorState,
  task: () => Promise<T>,
): Promise<T> {
  const run = state.queue.then(task);
  state.queue = run.catch(() => undefined);
  return run;
}

/** The endpoint's XY-backed sibling params on the node's device model. */
function xyColorParamsFor(
  node: ESPRMMatterNode,
  endpointId: number,
): ESPRMMatterDeviceParam[] {
  const params: ESPRMMatterDeviceParam[] = [];
  for (const device of node.nodeConfig?.devices ?? []) {
    for (const param of device.params ?? []) {
      const matterParam = param as ESPRMMatterDeviceParam;
      if (
        matterParam.xyColorComponent !== undefined &&
        matterParam.endpointId === endpointId
      ) {
        params.push(matterParam);
      }
    }
  }
  return params;
}

/**
 * MoveToColor command fields (tags 0–4) in the Matter data-value dictionary
 * shape the native control bridge consumes (TLV encoding happens natively) —
 * the same wire convention app registry resolvers use for their invoke
 * payloads.
 */
function moveToColorCommandFields(
  colorX: number,
  colorY: number,
): Record<string, unknown> {
  const unsignedField = (contextTag: number, value: number) => ({
    contextTag,
    data: { type: "UnsignedInteger", value },
  });
  return {
    type: "Structure",
    value: [
      unsignedField(0, colorX),
      unsignedField(1, colorY),
      unsignedField(2, 0), // TransitionTime
      unsignedField(3, 0), // OptionsMask
      unsignedField(4, 0), // OptionsOverride
    ],
  };
}

/** The sibling param's value as a number, or undefined when it has none. */
function siblingValue(
  siblings: ESPRMMatterDeviceParam[],
  component: "hue" | "saturation",
): number | undefined {
  const sibling = siblings.find((p) => p.xyColorComponent === component);
  const value = Number(sibling?.value);
  return Number.isFinite(value) ? value : undefined;
}

/**
 * Current hue/sat of the endpoint: sibling params, else cached pair, else
 * defaults. Params come first: reports from other controllers update them,
 * not the cache.
 */
function currentComponents(
  siblings: ESPRMMatterDeviceParam[],
  state: XyColorState,
): { hue: number; saturation: number } {
  const cached =
    state.rawX !== undefined && state.rawY !== undefined
      ? matterXyToHueSaturation(state.rawX, state.rawY)
      : undefined;
  return {
    hue:
      siblingValue(siblings, "hue") ??
      cached?.hue ??
      MatterXyColorControl.DEFAULT_HUE_DEG,
    saturation:
      siblingValue(siblings, "saturation") ??
      cached?.saturation ??
      MatterXyColorControl.DEFAULT_SATURATION_PCT,
  };
}

/** Same convention as registry resolvers: decoded values are strings. */
function reflectComponents(
  siblings: ESPRMMatterDeviceParam[],
  hue: number,
  saturation: number,
): void {
  for (const sibling of siblings) {
    sibling.value = String(
      Math.round(sibling.xyColorComponent === "hue" ? hue : saturation),
    );
  }
}

/**
 * Writes one color component of an XY-backed endpoint by invoking
 * `MoveToColor` with the (X, Y) pair derived from the new component and the
 * sibling's current value, then reflects both components onto the live params
 * and the cache (a write is otherwise only visible once the device reports
 * X/Y back). Serialised with other reads/writes on the same endpoint.
 * @param param - XY-backed param being written (`xyColorComponent` set).
 * @param node - Node owning the param.
 * @param value - New component value as the caller supplied it.
 * @returns The transport response for the `MoveToColor` invoke.
 */
export async function writeXyColorParam(
  param: ESPRMMatterDeviceParam,
  node: ESPRMMatterNode,
  value: unknown,
): Promise<unknown> {
  const matterNodeId = node.matterNodeId;
  const endpointId = param.endpointId;
  if (!matterNodeId || endpointId === undefined) {
    throw new Error(
      `Missing Matter addressing for XY color param ${param.name}`,
    );
  }
  const edited = Number(value);
  if (!Number.isFinite(edited)) {
    throw new Error(
      `Invalid ${param.xyColorComponent} value for ${param.name}: ${String(value)}`,
    );
  }
  const state = stateFor(node, endpointId);
  return serializeOnEndpoint(state, async () => {
    // Resolve the sibling only now, so an earlier queued write's result is
    // what this pair composes with.
    const siblings = xyColorParamsFor(node, endpointId);
    const current = currentComponents(siblings, state);
    const hue = param.xyColorComponent === "hue" ? edited : current.hue;
    const saturation =
      param.xyColorComponent === "saturation" ? edited : current.saturation;

    const { x, y } = hueSaturationToMatterXy(hue, saturation);
    const response = await executeMatterControl(node, {
      operation: MatterControlOperations.INVOKE,
      matterNodeId,
      endpointId,
      clusterId: MatterXyColorControl.CLUSTER_ID,
      commandId: MatterXyColorControl.MOVE_TO_COLOR_COMMAND_ID,
      invokePayload: moveToColorCommandFields(x, y),
    });
    state.rawX = x;
    state.rawY = y;
    reflectComponents(siblings, hue, saturation);
    return response;
  });
}

/**
 * Reads the endpoint's CurrentX/CurrentY pair and projects it onto the
 * XY-backed params (both siblings — the pair decodes to both components).
 * Serialised with other reads/writes on the same endpoint so a slow read
 * cannot overwrite the cache with a pair older than a write that completed
 * meanwhile.
 * @param param - XY-backed param being read (`xyColorComponent` set).
 * @param node - Node owning the param.
 */
export async function readXyColorParam(
  param: ESPRMMatterDeviceParam,
  node: ESPRMMatterNode,
): Promise<void> {
  const matterNodeId = node.matterNodeId;
  const endpointId = param.endpointId;
  if (!matterNodeId || endpointId === undefined) {
    throw new Error(
      `Missing Matter addressing for XY color param ${param.name}`,
    );
  }
  const readAttribute = async (attributeId: number): Promise<number> => {
    const result = (await executeMatterControl(node, {
      operation: MatterControlOperations.READ,
      matterNodeId,
      endpointId,
      clusterId: MatterXyColorControl.CLUSTER_ID,
      attributeId,
    })) as { value?: unknown } | null;
    return Number(result?.value);
  };
  const state = stateFor(node, endpointId);
  return serializeOnEndpoint(state, async () => {
    const [x, y] = await Promise.all([
      readAttribute(MatterXyColorControl.CURRENT_X_ATTRIBUTE),
      readAttribute(MatterXyColorControl.CURRENT_Y_ATTRIBUTE),
    ]);
    if (Number.isFinite(x)) state.rawX = x;
    if (Number.isFinite(y)) state.rawY = y;
    if (state.rawX === undefined || state.rawY === undefined) {
      return;
    }
    const { hue, saturation } = matterXyToHueSaturation(
      state.rawX,
      state.rawY,
    );
    reflectComponents(xyColorParamsFor(node, endpointId), hue, saturation);
  });
}

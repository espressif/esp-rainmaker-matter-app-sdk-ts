/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

describe("[Unit Test]: ESPRMUser - EventSubscriptionModel", () => {
  function setupPatchedUser() {
    jest.resetModules();

    const { ESPRMUser } = require("@espressif/rainmaker-base-sdk");
    const parentSubscribe = jest.fn();
    const parentUnsubscribe = jest.fn();
    const parentTrigger = jest.fn();
    const parentRemoveAllCallbacks = jest.fn();

    ESPRMUser.prototype.subscribe = parentSubscribe;
    ESPRMUser.prototype.unsubscribe = parentUnsubscribe;
    ESPRMUser.prototype.trigger = parentTrigger;
    ESPRMUser.prototype.removeAllCallbacks = parentRemoveAllCallbacks;

    const { ESPRMMatterBase } = require("../../src/ESPRMMatterBase");
    const { ESPRMMatterEventType } = require("../../src/types/subscription");

    const discoveryCleanup = jest.fn();
    const lostCleanup = jest.fn();

    const adapter = {
      startDiscovery: jest.fn().mockResolvedValue(discoveryCleanup),
      addLostListener: jest.fn().mockResolvedValue(lostCleanup),
      stopDiscoveryForType: jest.fn().mockResolvedValue(undefined),
      stopDiscovery: jest.fn().mockResolvedValue(undefined),
    };

    ESPRMMatterBase.ESPMatterLocalDiscoveryAdapter = adapter;

    require("../../src/methods/ESPRMUser/EventSubscriptionModel");

    const user = Object.create(ESPRMUser.prototype) as {
      eventCallbacks: Record<string, Function[]>;
      subscribe: Function;
      unsubscribe: Function;
      removeAllCallbacks: Function;
    };
    user.eventCallbacks = {};

    return {
      user,
      adapter,
      parentSubscribe,
      parentUnsubscribe,
      parentTrigger,
      parentRemoveAllCallbacks,
      ESPRMMatterEventType,
      discoveryCleanup,
      lostCleanup,
    };
  }

  test("forwards non-Matter subscribe to parent method", () => {
    const { user, parentSubscribe } = setupPatchedUser();
    const cb = jest.fn();

    user.subscribe("com.example.custom", cb);

    expect(parentSubscribe).toHaveBeenCalledTimes(1);
    expect(parentSubscribe).toHaveBeenCalledWith("com.example.custom", cb, undefined);
  });

  test("starts discovery once for repeated localDiscovery subscribe", async () => {
    const { user, adapter, ESPRMMatterEventType } = setupPatchedUser();
    const cb1 = jest.fn();
    const cb2 = jest.fn();

    user.subscribe(ESPRMMatterEventType.matterLocalDiscovery, cb1);
    user.subscribe(ESPRMMatterEventType.matterLocalDiscovery, cb2);

    expect(adapter.startDiscovery).toHaveBeenCalledTimes(1);
    await Promise.resolve();
    expect(adapter.startDiscovery).toHaveBeenCalledTimes(1);
  });

  test("subscribing to lost event attaches lost listener", () => {
    const { user, adapter, ESPRMMatterEventType } = setupPatchedUser();
    const cb = jest.fn();

    user.subscribe(ESPRMMatterEventType.matterLocalDiscoveryLost, cb);

    expect(adapter.startDiscovery).toHaveBeenCalledTimes(1);
    expect(adapter.addLostListener).toHaveBeenCalledTimes(1);
  });

  test("discovery callback dispatches subscribed localDiscovery callback", async () => {
    const { user, adapter, ESPRMMatterEventType } = setupPatchedUser();
    const cb = jest.fn();

    user.subscribe(ESPRMMatterEventType.matterLocalDiscovery, cb);
    const discoveredHandler = adapter.startDiscovery.mock.calls[0][0];

    discoveredHandler({ matterNodeId: "0001", host: "192.168.1.10", port: 5540 });

    expect(cb).toHaveBeenCalledTimes(1);
    const payload = cb.mock.calls[0][0];
    expect(payload).toHaveProperty("raw");
    expect(payload).toHaveProperty("transportDetails");
    expect(payload.transportDetails).toHaveProperty("metadata.matterNodeId", "0001");
    expect(payload.transportDetails).toHaveProperty("type", "matter");
    await Promise.resolve();
  });

  test("tears down discovery when all Matter callbacks are removed", async () => {
    const {
      user,
      adapter,
      ESPRMMatterEventType,
      discoveryCleanup,
      lostCleanup,
    } = setupPatchedUser();
    const discoveryCb = jest.fn();
    const lostCb = jest.fn();

    user.subscribe(ESPRMMatterEventType.matterLocalDiscovery, discoveryCb);
    user.subscribe(ESPRMMatterEventType.matterLocalDiscoveryLost, lostCb);
    await Promise.resolve();

    user.unsubscribe(ESPRMMatterEventType.matterLocalDiscoveryLost, lostCb);
    expect(lostCleanup).toHaveBeenCalledTimes(1);

    user.unsubscribe(ESPRMMatterEventType.matterLocalDiscovery, discoveryCb);
    await Promise.resolve();

    expect(discoveryCleanup).toHaveBeenCalledTimes(1);
    expect(adapter.stopDiscoveryForType).toHaveBeenCalledTimes(1);
  });
});


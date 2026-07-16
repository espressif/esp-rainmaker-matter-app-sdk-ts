/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { ESPRMNode, ESPRMAuth } from "@espressif/rainmaker-base-sdk";
import { MATTER_CONTROLLER_DEVICE_TYPE } from "./constants";
import { ESPRMMatterEventType } from "../types/subscription";


export const processMatterControllerNode = async (node: ESPRMNode) => {
    const isMatterController = node?.nodeConfig?.devices.find(device => device.type === MATTER_CONTROLLER_DEVICE_TYPE);
    if (isMatterController) {
        const auth = new ESPRMAuth();
        const user = await auth.getLoggedInUser();
        user?.trigger(ESPRMMatterEventType.matterControllerFound, {
            nodeId: node.id,
        });
    }
}
/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

// Matter control adapter interface (for platform implementations)
export {
  ESPMatterControlAdapterInterface,
  ESPMatterControlResult,
  ESPMatterAttributeReadResult,
  ESPMatterInitConfig,
  ESPMatterSubscribeAttribute,
  ESPMatterAttributeReport,
  ESPMatterSubscribeResult,
} from "./ESPMatterControlAdapterInterface";

export { matterLocalControlHandler } from "./matterLocalControlHandler";
export { matterControllerControlHandler } from "./matterControllerControlHandler";
export {
  isMatterDataValueStructure,
  isWireReadyCommandFields,
  matterStructureToCommandFields,
} from "./matterStructureToCommandFields";
export {
  normalizeMatterWireType,
  toTypedAttributeValue,
  isWireReadyAttributeValue,
  resolveAttributeWireType,
} from "./commandFieldsCodec";
export {
  normalizeMatterNodeId,
  toControllerDataRequest,
  buildControllerCmdRespPayload,
} from "./toControllerDataRequest";
export { pollCmdRespRequest } from "./pollCmdRespRequest";
export {
  parseControllerReadValue,
  assertControllerWriteInvokeSuccess,
} from "./parseControllerCmdRespResult";

export { executeMatterControl, matterTransportHandlers } from "./executeMatterControl";

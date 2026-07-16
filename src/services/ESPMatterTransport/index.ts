/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

// Matter control adapter interface (for native implementations)
export {
  ESPMatterControlAdapterInterface,
  ESPMatterControlResult,
  ESPMatterAttributeReadResult,
  ESPMatterInitConfig,
  ESPMatterSubscribeAttribute,
  ESPMatterAttributeReport,
  ESPMatterSubscribeResult,
} from "./ESPMatterControlAdapterInterface";

export { matterLocalControllerHandler } from "./MatterLocalControllerHandler";

export { executeMatterControl, matterTransportHandlers } from "./executeMatterControl";

export type {
  MatterControlOperation,
  MatterControlErrorCode,
  MatterControlInput,
  MatterControlRequest,
  MatterTransportHandler,
} from "../../types/io/input";

export type {
  MatterControlReadResult,
  MatterControlResult,
} from "../../types/io/output";

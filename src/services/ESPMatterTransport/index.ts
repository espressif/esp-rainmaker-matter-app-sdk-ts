/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

// Matter local transport (implements base SDK's ESPTransportInterface)
export { ESPMatterLocalTransport } from "./ESPMatterLocalTransport";

// Matter control adapter interface (for native implementations)
export {
  ESPMatterControlAdapterInterface,
  ESPMatterControlResult,
  ESPMatterAttributeReadResult,
} from "./ESPMatterControlAdapterInterface";

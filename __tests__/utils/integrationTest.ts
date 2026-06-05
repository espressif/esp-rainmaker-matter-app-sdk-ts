/*
 * SPDX-FileCopyrightText: 2026 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

/** True when `.env.test` provides credentials for live RainMaker API tests. */
const integrationTestEnabled = Boolean(
  process.env.API_BASE_URL && process.env.USERNAME && process.env.PASSWORD
);

const describeIntegration = integrationTestEnabled ? describe : describe.skip;

export { describeIntegration, integrationTestEnabled };

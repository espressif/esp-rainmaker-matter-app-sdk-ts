/*
 * SPDX-FileCopyrightText: 2025 Espressif Systems (Shanghai) CO LTD
 *
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Script to verify that the version in package.json matches the pushed/created git tag version.
 * This script is used in the CI/CD pipeline at the publish-package job to ensure version consistency.
 */

import { readFile } from "fs/promises";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { formatMessage, ANSI_CODES } from "../utils.js";

// Get the directory path of this script
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
// Get root directory (two levels up from this script)
const rootDir = dirname(dirname(__dirname));

/**
 * Main function to verify package version against tag version
 */
async function verifyVersions() {
  // Get package version from root package.json
  const packageJsonPath = join(rootDir, "package.json");
  const packageJson = JSON.parse(await readFile(packageJsonPath, "utf8"));
  const packageVersion = packageJson.version;

  // Get tag version from environment variable
  const tagVersion = process.env.CI_COMMIT_TAG;

  if (!tagVersion) {
    console.error(
      formatMessage(
        "Error: CI_COMMIT_TAG environment variable is not set",
        ANSI_CODES.BOLD_ITALIC
      )
    );
    process.exit(1);
  }

  console.log(
    formatMessage(`Package version: ${packageVersion}`, ANSI_CODES.BOLD_ITALIC)
  );
  console.log(
    formatMessage(`Tag version: ${tagVersion}`, ANSI_CODES.BOLD_ITALIC)
  );

  // Remove 'v' prefix from tag if present for comparison
  const normalizedTagVersion = tagVersion.startsWith("v")
    ? tagVersion.slice(1)
    : tagVersion;

  if (packageVersion !== normalizedTagVersion) {
    console.error(
      formatMessage(
        `Error: Package version (${packageVersion}) does not match tag version (${normalizedTagVersion})`,
        ANSI_CODES.BOLD_ITALIC
      )
    );
    process.exit(1);
  }

  console.log(
    formatMessage(
      "✅ Package version matches tag version!",
      ANSI_CODES.BOLD_ITALIC
    )
  );
}

// Execute the verification
verifyVersions().catch((error) => {
  console.error(
    formatMessage(`Error: ${error.message}`, ANSI_CODES.BOLD_ITALIC)
  );
  process.exit(1);
});

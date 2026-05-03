/**
 * Vitest configuration for EDHB's Node-based simulation tests.
 *
 * The project has no browser runtime today, so tests run in the Node
 * environment and import the TypeScript simulation modules directly.
 */

import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node"
  }
});

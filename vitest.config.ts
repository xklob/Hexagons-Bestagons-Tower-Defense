/**
 * Vitest configuration for EDHB's Node-based simulation tests.
 *
 * Browser rendering is covered by Vite builds for now, so the behavior tests
 * stay in the Node environment and import TypeScript simulation modules.
 */

import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"]
  }
});

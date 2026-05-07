/**
 * Vitest configuration for EDHB's Node-based simulation tests.
 *
 * Browser workflows are covered by Playwright. Vitest stays in the Node
 * environment for fast behavior, helper, DOM-route, and coverage checks.
 */

import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    coverage: {
      exclude: ["src/**/*.d.ts"],
      include: ["src/**/*.ts"],
      provider: "v8",
      reporter: ["text", "html", "lcov"],
      reportsDirectory: "coverage"
    },
    environment: "node",
    include: ["tests/**/*.test.ts"]
  }
});

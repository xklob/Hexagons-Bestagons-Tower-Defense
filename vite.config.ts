/**
 * Vite configuration for the EDHB Pixi starter.
 *
 * The dev server loads `index.html` and `src/frontend/main.ts` locally, while
 * the frontend build writes static browser output under `dist/frontend`.
 */

import { defineConfig } from "vite";

/** Vite serves the Pixi starter and writes its static bundle away from package output files. */
export default defineConfig({
  build: {
    outDir: "dist/frontend",
    emptyOutDir: true
  },
  server: {
    host: "127.0.0.1"
  }
});

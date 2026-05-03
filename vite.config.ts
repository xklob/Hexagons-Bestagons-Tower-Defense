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

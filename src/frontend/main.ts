/**
 * Browser entry point for EDHB's Pixi-only canvas surface.
 *
 * This file owns startup only: it finds the DOM mount, initializes Pixi, attaches
 * the canvas, and hands the running `Application` to `FrontendGameApp`. Rendering,
 * setup state, HUD controls, project map loading, and backend command handling
 * live in focused modules under `src/frontend/`.
 */

import { Application } from "pixi.js";
import { COLORS } from "./constants.js";
import { getRequiredElement } from "./dom.js";
import { FrontendGameApp } from "./gameApp.js";

const stageHost = getRequiredElement<HTMLDivElement>("stage-host");
const app = new Application();

// Pixi's async initialization owns renderer creation and keeps the canvas sized
// to the single stage host element from `index.html`.
await app.init({
  resizeTo: stageHost,
  backgroundColor: COLORS.field,
  antialias: true,
  autoDensity: true,
  resolution: Math.min(window.devicePixelRatio, 2)
});

stageHost.appendChild(app.canvas);
app.canvas.setAttribute("aria-label", "EDHB canvas game surface");

const frontendGameApp = new FrontendGameApp(app);
await frontendGameApp.initialize();

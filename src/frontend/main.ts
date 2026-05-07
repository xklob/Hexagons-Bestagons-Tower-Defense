/**
 * Browser entry point for EDHB's hybrid Pixi board and DOM command shell.
 *
 * Startup owns browser integration only: it finds the DOM hosts, initializes
 * Pixi inside the battlefield region, then hands the canvas app, command-shell
 * root, and setup-hub root to `FrontendGameApp`.
 */

import { Application } from "pixi.js";
import { COLORS } from "./constants.js";
import { getRequiredElement } from "./dom.js";
import { FrontendGameApp } from "./gameApp.js";
import { registerFrontendTestBridge } from "./testBridge.js";

const stageHost = getRequiredElement<HTMLDivElement>("stage-host");
const shell = getRequiredElement<HTMLDivElement>("edhb-shell");
const setupHub = getRequiredElement<HTMLElement>("setup-hub");
const app = new Application();

await app.init({
  resizeTo: stageHost,
  backgroundColor: COLORS.field,
  antialias: true,
  autoDensity: true,
  resolution: Math.min(window.devicePixelRatio, 2)
});

stageHost.appendChild(app.canvas);
app.canvas.setAttribute("aria-label", "EDHB tactical battlefield");

const frontendGameApp = new FrontendGameApp(app, shell, setupHub);
await frontendGameApp.initialize();
registerFrontendTestBridge(frontendGameApp);

/**
 * Read-only browser test bridge for Playwright workflow coverage.
 *
 * The bridge is registered only when the page is loaded with `?edhbTest=1`.
 * Tests still interact through real DOM and canvas input; this object only
 * exposes snapshot state and canvas coordinates that are otherwise invisible
 * inside Pixi's single canvas element.
 */

import type { RunSnapshot, TileId, Vec2 } from "../index.js";
import type { FrontendGameApp } from "./gameApp.js";
import type { FrontendGameAppTestState } from "./types.js";

/** Read-only API exposed on `window.__EDHB_TEST__` during E2E runs. */
export interface EdhbBrowserTestBridge {
  readState(): FrontendGameAppTestState;
  getSnapshot(): RunSnapshot;
  getTileScreenPoint(tileId: TileId): Vec2 | null;
}

declare global {
  interface Window {
    __EDHB_TEST__?: EdhbBrowserTestBridge;
  }
}

function cloneBridgeValue<T>(value: T): T {
  return structuredClone(value);
}

/** Registers the bridge only for explicit local test requests. */
export function registerFrontendTestBridge(frontendGameApp: FrontendGameApp): void {
  const isRequested = new URLSearchParams(window.location.search).get("edhbTest") === "1";

  if (!isRequested) {
    return;
  }

  window.__EDHB_TEST__ = {
    readState: () => cloneBridgeValue(frontendGameApp.readTestState()),
    getSnapshot: () => cloneBridgeValue(frontendGameApp.readTestState().snapshot),
    getTileScreenPoint: (tileId) => frontendGameApp.getTestTileScreenPoint(tileId)
  };
}

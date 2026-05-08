/**
 * Read-only frontend state helpers used by the Playwright browser bridge.
 *
 * These helpers translate rendered app state into test-observable values
 * without adding any mutation path around `FrontendGameApp`.
 */

import type { RunSnapshot, TileId, Vec2 } from "../index.js";
import { toScreen, type BoardLayout } from "./lib.js";

/** Returns viewport-relative click coordinates for a rendered board tile. */
export function getTileScreenPoint(snapshot: RunSnapshot, layout: BoardLayout, canvas: HTMLCanvasElement, tileId: TileId): Vec2 | null {
  const tile = snapshot.board.tiles.find((candidate) => candidate.id === tileId);

  if (!tile) {
    return null;
  }

  const point = toScreen(tile.center, layout);
  const bounds = canvas.getBoundingClientRect();

  return {
    x: bounds.left + point.x,
    y: bounds.top + point.y
  };
}

/**
 * Small DOM and pointer helpers for the Pixi browser entry point.
 *
 * Pixi owns all visible UI, but startup still needs a host element from
 * `index.html`, and canvas pointer events need conversion from viewport
 * coordinates into canvas-local screen coordinates.
 */

import type { Vec2 } from "../index.js";
import type { HudHitArea } from "./types.js";

/**
 * Returns a required DOM element with a narrower static type.
 *
 * The Pixi surface needs one host element in the HTML document. This helper
 * keeps startup failure explicit if the entry markup changes.
 */
export function getRequiredElement<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);

  if (!element) {
    throw new Error(`Missing required element #${id}.`);
  }

  return element as T;
}

/**
 * Converts a pointer event to canvas-local screen coordinates.
 *
 * Browser pointer positions are viewport-relative; subtracting the canvas bounds
 * makes them comparable to Pixi screen coordinates and HUD hit areas.
 */
export function getCanvasPoint(canvas: HTMLCanvasElement, event: PointerEvent): Vec2 {
  const bounds = canvas.getBoundingClientRect();

  return {
    x: event.clientX - bounds.left,
    y: event.clientY - bounds.top
  };
}

/**
 * Returns true when a point falls inside any provided HUD panel.
 *
 * This keeps native canvas tile selection from firing underneath Pixi UI
 * controls, even though both use the same canvas element.
 */
export function isPointInsideHitAreas(point: Vec2, hitAreas: readonly HudHitArea[]): boolean {
  return hitAreas.some(
    (area) =>
      point.x >= area.x &&
      point.x <= area.x + area.width &&
      point.y >= area.y &&
      point.y <= area.y + area.height
  );
}

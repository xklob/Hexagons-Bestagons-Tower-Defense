/**
 * Small DOM and pointer helpers for the Pixi browser entry point.
 *
 * The DOM owns the command shell while Pixi owns the battlefield canvas. Startup
 * needs required shell regions from `index.html`, and canvas pointer events need
 * conversion from viewport coordinates into canvas-local screen coordinates.
 */

import type { Vec2 } from "../index.js";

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
 * makes them comparable to Pixi screen coordinates.
 */
export function getCanvasPoint(canvas: HTMLCanvasElement, event: MouseEvent | PointerEvent): Vec2 {
  const bounds = canvas.getBoundingClientRect();

  return {
    x: event.clientX - bounds.left,
    y: event.clientY - bounds.top
  };
}

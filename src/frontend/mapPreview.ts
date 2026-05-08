/**
 * DOM/SVG map preview helpers shared by setup and campaign screens.
 *
 * These helpers draw a compact, snapshot-backed board preview without touching
 * Pixi or gameplay state. Setup panels use the preview for generated maps, and
 * Campaign level cards use the same rendering language for authored maps.
 */

import type { BoardSnapshot, BoardTileSnapshot, Vec2 } from "../index.js";
import { createText, element } from "./commandShellElements.js";

/** Creates the SVG mini-map shown in setup and campaign cards. */
export function createMapPreviewSvg(board: BoardSnapshot): SVGSVGElement {
  const svg = createSvgElement<SVGSVGElement>("svg", "setup-map-preview-svg");
  svg.setAttribute("viewBox", "0 0 320 240");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", `${board.mapSource.label} map preview`);
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");

  if (board.tiles.length === 0) {
    const emptyText = createSvgElement<SVGTextElement>("text", "setup-preview-empty");
    emptyText.setAttribute("x", "160");
    emptyText.setAttribute("y", "124");
    emptyText.setAttribute("text-anchor", "middle");
    emptyText.textContent = "No map tiles";
    svg.append(emptyText);
    return svg;
  }

  const bounds = getPreviewBounds(board.tiles, board.tileRadius);
  const scale = getPreviewScale(bounds);
  const pathTileIds = new Set(board.currentPath);
  const tilesById = new Map(board.tiles.map((tile) => [tile.id, tile]));
  const routePoints = board.currentPath.flatMap((tileId) => {
    const tile = tilesById.get(tileId);

    return tile ? [formatPreviewPoint(toPreviewPoint(tile.center, bounds, scale))] : [];
  });

  if (routePoints.length > 1) {
    const route = createSvgElement<SVGPolylineElement>("polyline", "setup-preview-route");
    route.setAttribute("points", routePoints.join(" "));
    svg.append(route);
  }

  for (const tile of [...board.tiles].sort(comparePreviewTiles)) {
    const center = toPreviewPoint(tile.center, bounds, scale);
    const polygon = createSvgElement<SVGPolygonElement>("polygon", getPreviewTileClass(tile, board, pathTileIds));
    polygon.setAttribute("points", hexPolygonPoints(center, Math.max(4, board.tileRadius * scale * 0.84)));
    polygon.setAttribute("data-tile-id", tile.id);
    svg.append(polygon);
  }

  return svg;
}

/** Creates the small legend explaining preview colors. */
export function createPreviewLegend(): HTMLElement {
  return element("div", "setup-preview-legend", [
    createPreviewLegendItem("Path", "is-path"),
    createPreviewLegendItem("Buildable", "is-buildable"),
    createPreviewLegendItem("Entrance", "is-entrance"),
    createPreviewLegendItem("Goal", "is-goal")
  ]);
}

/** Creates one compact map-preview metadata cell. */
export function createPreviewStat(label: string, value: string): HTMLElement {
  return element("div", "", [createText("span", label), createText("strong", value)]);
}

/** Computes the board bounds including one tile radius of breathing room. */
function getPreviewBounds(tiles: readonly BoardTileSnapshot[], tileRadius: number): { minX: number; minY: number; width: number; height: number } {
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;

  for (const tile of tiles) {
    minX = Math.min(minX, tile.center.x - tileRadius);
    minY = Math.min(minY, tile.center.y - tileRadius);
    maxX = Math.max(maxX, tile.center.x + tileRadius);
    maxY = Math.max(maxY, tile.center.y + tileRadius);
  }

  return {
    minX,
    minY,
    width: Math.max(1, maxX - minX),
    height: Math.max(1, maxY - minY)
  };
}

/** Returns a scale that fits the full board inside the preview view box. */
function getPreviewScale(bounds: { width: number; height: number }): number {
  const horizontalScale = 276 / bounds.width;
  const verticalScale = 196 / bounds.height;

  return Math.min(horizontalScale, verticalScale);
}

/** Converts a world-space tile center to SVG preview coordinates. */
function toPreviewPoint(point: Vec2, bounds: { minX: number; minY: number; width: number; height: number }, scale: number): Vec2 {
  const renderedWidth = bounds.width * scale;
  const renderedHeight = bounds.height * scale;

  return {
    x: (320 - renderedWidth) / 2 + (point.x - bounds.minX) * scale,
    y: (240 - renderedHeight) / 2 + (point.y - bounds.minY) * scale
  };
}

/** Sorts tiles so upper rows draw first and later rows can overlap cleanly. */
function comparePreviewTiles(a: BoardTileSnapshot, b: BoardTileSnapshot): number {
  return a.center.y - b.center.y || a.center.x - b.center.x;
}

/** Builds semantic CSS classes for one preview tile. */
function getPreviewTileClass(tile: BoardTileSnapshot, board: BoardSnapshot, pathTileIds: ReadonlySet<string>): string {
  const classes = ["setup-preview-tile"];

  if (pathTileIds.has(tile.id)) {
    classes.push("is-path");
  }

  if (!tile.buildable) {
    classes.push("is-fixed");
  }

  if (tile.blocked) {
    classes.push("is-blocked");
  }

  if (tile.id === board.entranceTileId) {
    classes.push("is-entrance");
  }

  if (tile.id === board.goalTileId) {
    classes.push("is-goal");
  }

  return classes.join(" ");
}

/** Formats one SVG point with stable, compact decimals. */
function formatPreviewPoint(point: Vec2): string {
  return `${point.x.toFixed(2)},${point.y.toFixed(2)}`;
}

/** Returns six pointy-top hex vertices in the SVG point-list format. */
function hexPolygonPoints(center: Vec2, radius: number): string {
  const points: string[] = [];

  for (let side = 0; side < 6; side += 1) {
    const angle = (Math.PI / 180) * (60 * side - 30);
    points.push(formatPreviewPoint({ x: center.x + radius * Math.cos(angle), y: center.y + radius * Math.sin(angle) }));
  }

  return points.join(" ");
}

/** Creates a namespaced SVG element with optional classes. */
function createSvgElement<TElement extends SVGElement>(tagName: string, className = ""): TElement {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tagName) as TElement;

  if (className) {
    node.setAttribute("class", className);
  }

  return node;
}

/** Creates one color-key row for the map preview legend. */
function createPreviewLegendItem(label: string, className: string): HTMLElement {
  return element("span", "setup-preview-legend-item", [element("i", className), document.createTextNode(label)]);
}

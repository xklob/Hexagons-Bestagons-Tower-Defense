/**
 * Deterministic board generation for EDHB runs.
 *
 * This file turns public map settings into `BoardState` records before the
 * simulation starts. It owns shape validation, axial-coordinate tile sets,
 * entrance and goal selection, and endpoint buildability. It does not run
 * pathfinding or mutate a live run; `createGameState` computes the initial
 * route after receiving the generated board.
 */

import { axialToWorld, neighborCoords, toTileId } from "../math/hex.js";
import { DEFAULT_GAME_CONTENT } from "./content.js";
import type { BoardState, BoardTile, HexCoord, MapGenerationSettings, MapShape } from "./types.js";

/** Default generated map used by `createDefaultGameState` and `new RunController()`. */
export const DEFAULT_MAP_GENERATION_SETTINGS = {
  shape: "spiral",
  radius: 4
} as const satisfies MapGenerationSettings;

/** Inclusive radius limits for each public generated-map shape. */
export const MAP_RADIUS_LIMITS = {
  square: { min: 2, max: 6 },
  hexagon: { min: 2, max: 6 },
  spiral: { min: 4, max: 6 }
} as const satisfies Record<MapShape, { min: number; max: number }>;

const MAP_SHAPES: MapShape[] = ["square", "hexagon", "spiral"];
const SPIRAL_BRIDGE_STEP: HexCoord = { q: 1, r: -1 };

/**
 * Creates a fresh board from deterministic public map settings.
 *
 * Callers may pass a partial settings object; omitted fields fall back to the
 * generated default. Invalid shapes or radius values throw before any run
 * state exists, making setup failures explicit and easy to test.
 */
export function createGeneratedBoard(settings: Partial<MapGenerationSettings> = {}): BoardState {
  const mapSettings = normalizeMapGenerationSettings(settings);
  const shapeDefinition = createShapeDefinition(mapSettings);
  const tiles = createTiles(shapeDefinition.coords, mapSettings, shapeDefinition.entranceCoord, shapeDefinition.goalCoord);

  return {
    mapSource: {
      kind: "generated",
      label: formatGeneratedMapLabel(mapSettings),
      settings: { ...mapSettings }
    },
    mapSettings,
    tiles,
    tileRadius: DEFAULT_GAME_CONTENT.board.tileRadius,
    entranceTileId: toTileId(shapeDefinition.entranceCoord),
    goalTileId: toTileId(shapeDefinition.goalCoord),
    currentPath: [],
    pathVersion: 1
  };
}

/**
 * Normalizes and validates map settings from frontend or test callers.
 *
 * The returned object is a complete public settings value that can be stored in
 * snapshots without exposing optional setup input.
 */
export function normalizeMapGenerationSettings(settings: Partial<MapGenerationSettings> = {}): MapGenerationSettings {
  const shape = settings.shape ?? DEFAULT_MAP_GENERATION_SETTINGS.shape;

  if (!isMapShape(shape)) {
    throw new RangeError(`Map shape must be one of: ${MAP_SHAPES.join(", ")}.`);
  }

  const radius = settings.radius ?? DEFAULT_MAP_GENERATION_SETTINGS.radius;
  const limits = MAP_RADIUS_LIMITS[shape];

  if (!Number.isInteger(radius)) {
    throw new RangeError("Map radius must be an integer.");
  }

  if (radius < limits.min || radius > limits.max) {
    throw new RangeError(`Map radius for ${shape} must be between ${limits.min} and ${limits.max}.`);
  }

  return { shape, radius };
}

/** Returns true when an unknown value is one of the public map shape ids. */
export function isMapShape(value: unknown): value is MapShape {
  return typeof value === "string" && MAP_SHAPES.includes(value as MapShape);
}

/** Internal shape result before common tile construction applies endpoint flags. */
interface ShapeDefinition {
  coords: HexCoord[];
  entranceCoord: HexCoord;
  goalCoord: HexCoord;
}

/** Dispatches public settings to the matching coordinate generator. */
function createShapeDefinition(settings: MapGenerationSettings): ShapeDefinition {
  if (settings.shape === "square") {
    return createSquareShape(settings.radius);
  }

  if (settings.shape === "hexagon") {
    return createHexagonShape(settings.radius);
  }

  return createSpiralShape(settings.radius);
}

/** Formats public generated settings for snapshots and setup UI. */
function formatGeneratedMapLabel(settings: MapGenerationSettings): string {
  return `${settings.shape[0]?.toUpperCase() ?? ""}${settings.shape.slice(1)} radius ${settings.radius}`;
}

/** Creates a square-like axial board from inclusive q/r ranges. */
function createSquareShape(radius: number): ShapeDefinition {
  const coords: HexCoord[] = [];

  for (let q = -radius; q <= radius; q += 1) {
    for (let r = -radius; r <= radius; r += 1) {
      coords.push({ q, r });
    }
  }

  return {
    coords,
    entranceCoord: { q: -radius, r: 0 },
    goalCoord: { q: radius, r: 0 }
  };
}

/** Creates a true axial hexagon containing every tile within the given ring radius. */
function createHexagonShape(radius: number): ShapeDefinition {
  return {
    coords: createHexagonCoords(radius),
    entranceCoord: { q: -radius, r: 0 },
    goalCoord: { q: radius, r: 0 }
  };
}

/**
 * Creates an outside-to-center spiral by removing an interior spiral wall.
 *
 * The board starts as a true hexagon, then the generated spiral route is used
 * as missing wall tiles rather than as the playable path. The remaining tile
 * set gives BFS a winding outside lane while leaving buildable cells around it.
 */
function createSpiralShape(radius: number): ShapeDefinition {
  const entranceCoord = { q: -radius, r: 0 };
  const goalCoord = { q: 0, r: 0 };
  const wallIds = new Set(createSpiralRoute(radius).map(toTileId));
  const endpointIds = new Set([toTileId(entranceCoord), toTileId(goalCoord)]);
  const coords = createHexagonCoords(radius).filter((coord) => {
    const id = toTileId(coord);

    return endpointIds.has(id) || !wallIds.has(id);
  });

  return {
    coords,
    entranceCoord,
    goalCoord
  };
}

/**
 * Builds the ordered coordinate route used as the v1 spiral wall.
 *
 * Each perimeter ring leaves one gap, then a bridge tile steps inward to the
 * next smaller ring. When these coordinates are removed from a full hex board,
 * they act as a wall that forces a winding route through the remaining tiles.
 */
function createSpiralRoute(radius: number): HexCoord[] {
  const route: HexCoord[] = [];

  for (let ringRadius = radius, ringIndex = 0; ringRadius >= 1; ringRadius -= 2, ringIndex += 1) {
    const ring = ringCoords(ringRadius);
    const segment = ringIndex % 2 === 0 ? ring.slice(1) : ring.slice(1).reverse();
    const endCoord = segment.at(-1);

    route.push(...segment);

    if (!endCoord) {
      continue;
    }

    if (ringRadius > 1) {
      const bridgeCoord = addCoords(endCoord, SPIRAL_BRIDGE_STEP);
      route.push(bridgeCoord);

      if (ringRadius === 2) {
        route.push({ q: 0, r: 0 });
      }

      continue;
    }

    route.push({ q: 0, r: 0 });
  }

  return route;
}

/** Creates the full coordinate set for a true hexagon before shape-specific edits. */
function createHexagonCoords(radius: number): HexCoord[] {
  const coords: HexCoord[] = [];

  for (let q = -radius; q <= radius; q += 1) {
    for (let r = -radius; r <= radius; r += 1) {
      const coord = { q, r };

      if (hexDistance(coord) <= radius) {
        coords.push(coord);
      }
    }
  }

  return coords;
}

/**
 * Returns one axial ring in perimeter order.
 *
 * The first coordinate is intentionally later omitted by the spiral route so
 * each ring has a gap and cannot become a closed shortcut loop.
 */
function ringCoords(radius: number): HexCoord[] {
  let coord = scaleCoord({ q: -1, r: 1 }, radius);
  const coords: HexCoord[] = [];

  for (let side = 0; side < 6; side += 1) {
    const direction = neighborCoords({ q: 0, r: 0 })[side];

    if (!direction) {
      continue;
    }

    for (let step = 0; step < radius; step += 1) {
      coords.push(coord);
      coord = addCoords(coord, direction);
    }
  }

  return coords;
}

/**
 * Creates board tiles and marks entrance and goal as walkable but not buildable.
 *
 * All other generated tiles are buildable in v1. Pathfinding still treats every
 * unblocked existing tile as walkable, matching the current board model.
 */
function createTiles(
  coords: HexCoord[],
  settings: MapGenerationSettings,
  entranceCoord: HexCoord,
  goalCoord: HexCoord
): Record<string, BoardTile> {
  const tiles: Record<string, BoardTile> = {};
  const entranceTileId = toTileId(entranceCoord);
  const goalTileId = toTileId(goalCoord);

  for (const coord of coords) {
    const id = toTileId(coord);

    tiles[id] = {
      id,
      coord,
      center: axialToWorld(coord, DEFAULT_GAME_CONTENT.board.tileRadius),
      buildable: id !== entranceTileId && id !== goalTileId,
      blockedByTowerId: null
    };
  }

  if (!tiles[entranceTileId] || !tiles[goalTileId]) {
    throw new Error(`Generated ${settings.shape} map is missing its entrance or goal tile.`);
  }

  return tiles;
}

/** Returns axial hex distance from the origin. */
function hexDistance(coord: HexCoord): number {
  return Math.max(Math.abs(coord.q), Math.abs(coord.r), Math.abs(coord.q + coord.r));
}

/** Adds two axial coordinates component-wise. */
function addCoords(a: HexCoord, b: HexCoord): HexCoord {
  return {
    q: a.q + b.q,
    r: a.r + b.r
  };
}

/** Multiplies one axial coordinate by a scalar ring radius. */
function scaleCoord(coord: HexCoord, scalar: number): HexCoord {
  return {
    q: coord.q * scalar,
    r: coord.r * scalar
  };
}

/**
 * Validation and board construction for custom-authored EDHB maps.
 *
 * Authored maps are JSON-friendly records that name the present hex tiles,
 * entrance, goal, and optional non-buildable cells. Missing tiles are walls.
 * Present tiles remain walkable unless a tower occupies them, matching the
 * existing generated-board pathfinding model.
 */

import { axialToWorld, toTileId } from "../math/hex.js";
import { findPath } from "../simulation/pathing.js";
import { DEFAULT_GAME_CONTENT } from "./content.js";
import type { AuthoredMapDefinition, AuthoredMapTileDefinition, BoardState, BoardTile, HexCoord } from "./types.js";

/** Minimum number of present tiles an authored map must contain. */
export const MIN_AUTHORED_MAP_TILES = 5;

/** Maximum number of present tiles an authored map may contain in the current prototype. */
export const MAX_AUTHORED_MAP_TILES = 250;

const DEFAULT_AUTHORED_MAP_DEFINITIONS = [
  {
    id: "training-pass",
    label: "Training Pass",
    entrance: { q: -3, r: 0 },
    goal: { q: 3, r: 0 },
    tiles: [
      { q: -3, r: 0, buildable: false },
      { q: -2, r: 0, buildable: false },
      { q: -1, r: 0 },
      { q: 0, r: 0 },
      { q: 1, r: 0 },
      { q: 2, r: 0, buildable: false },
      { q: 3, r: 0, buildable: false },
      { q: -2, r: 1 },
      { q: -1, r: 1 },
      { q: 0, r: 1 },
      { q: 1, r: 1 },
      { q: 2, r: -1 },
      { q: 1, r: -1 },
      { q: 0, r: -1 },
      { q: -1, r: -1 }
    ]
  },
  {
    id: "crooked-crossing",
    label: "Crooked Crossing",
    entrance: { q: -4, r: 1 },
    goal: { q: 3, r: -2 },
    tiles: [
      { q: -4, r: 1, buildable: false },
      { q: -3, r: 1 },
      { q: -2, r: 1 },
      { q: -1, r: 0 },
      { q: 0, r: 0 },
      { q: 1, r: -1 },
      { q: 2, r: -1 },
      { q: 3, r: -2, buildable: false },
      { q: -3, r: 0 },
      { q: -2, r: 0 },
      { q: -1, r: 1 },
      { q: 0, r: -1 },
      { q: 1, r: 0 },
      { q: 2, r: -2 },
      { q: 0, r: 1 },
      { q: 1, r: -2 }
    ]
  }
] as const satisfies readonly AuthoredMapDefinition[];

/** Built-in authored maps available to tests, API callers, and the Pixi catalog. */
export const DEFAULT_AUTHORED_MAPS = validateAuthoredMapCatalog(DEFAULT_AUTHORED_MAP_DEFINITIONS);

/**
 * Validates one authored map and returns a normalized copy.
 *
 * The returned definition has trimmed text fields, sorted tile entries, copied
 * endpoint coordinates, and explicit endpoint non-buildability. Validation also
 * proves the present tiles contain at least one entrance-to-goal route.
 */
export function validateAuthoredMapDefinition(definition: AuthoredMapDefinition): AuthoredMapDefinition {
  const normalized = normalizeAuthoredMapDefinition(definition);
  const board = createAuthoredBoardFromNormalized(normalized);
  const path = findPath(board, board.entranceTileId, board.goalTileId);

  if (path.length === 0) {
    throw new RangeError(`Authored map "${normalized.label}" must contain a walkable entrance-to-goal path.`);
  }

  return normalized;
}

/**
 * Creates a fresh board from a validated custom map definition.
 *
 * The board mirrors generated board output: no live simulation state exists
 * yet, and `createGameStateFromAuthoredMap` computes the initial path before
 * the run begins.
 */
export function createAuthoredBoard(definition: AuthoredMapDefinition): BoardState {
  return createAuthoredBoardFromNormalized(validateAuthoredMapDefinition(definition));
}

/** Validates that a catalog contains unique ids and individually playable maps. */
export function validateAuthoredMapCatalog(definitions: readonly AuthoredMapDefinition[]): readonly AuthoredMapDefinition[] {
  const ids = new Set<string>();
  const validated: AuthoredMapDefinition[] = [];

  for (const definition of definitions) {
    const normalized = validateAuthoredMapDefinition(definition);

    if (ids.has(normalized.id)) {
      throw new RangeError(`Authored map catalog contains duplicate id "${normalized.id}".`);
    }

    ids.add(normalized.id);
    validated.push(normalized);
  }

  return validated;
}

/** Parses pasted JSON into a validated authored map definition. */
export function parseAuthoredMapJson(json: string): AuthoredMapDefinition {
  let value: unknown;

  try {
    value = JSON.parse(json);
  } catch (error) {
    throw new SyntaxError(`Authored map JSON could not be parsed: ${String(error instanceof Error ? error.message : error)}`);
  }

  return validateAuthoredMapDefinition(value as AuthoredMapDefinition);
}

/** Serializes an authored map with stable field ordering for clipboard sharing. */
export function stringifyAuthoredMapDefinition(definition: AuthoredMapDefinition): string {
  const normalized = validateAuthoredMapDefinition(definition);

  return JSON.stringify(
    {
      id: normalized.id,
      label: normalized.label,
      entrance: normalized.entrance,
      goal: normalized.goal,
      tiles: normalized.tiles.map((tile) => ({
        q: tile.q,
        r: tile.r,
        ...(tile.buildable === false ? { buildable: false } : {})
      }))
    },
    null,
    2
  );
}

/** Builds a board after validation has already normalized the map definition. */
function createAuthoredBoardFromNormalized(definition: AuthoredMapDefinition): BoardState {
  const entranceTileId = toTileId(definition.entrance);
  const goalTileId = toTileId(definition.goal);
  const tiles: Record<string, BoardTile> = {};

  for (const tileDefinition of definition.tiles) {
    const coord = { q: tileDefinition.q, r: tileDefinition.r };
    const id = toTileId(coord);

    tiles[id] = {
      id,
      coord,
      center: axialToWorld(coord, DEFAULT_GAME_CONTENT.board.tileRadius),
      buildable: id !== entranceTileId && id !== goalTileId && tileDefinition.buildable !== false,
      blockedByTowerId: null
    };
  }

  return {
    mapSource: {
      kind: "authored",
      id: definition.id,
      label: definition.label
    },
    mapSettings: null,
    tiles,
    tileRadius: DEFAULT_GAME_CONTENT.board.tileRadius,
    entranceTileId,
    goalTileId,
    currentPath: [],
    pathVersion: 1
  };
}

/** Returns a normalized copy after checking basic shape, bounds, and endpoints. */
function normalizeAuthoredMapDefinition(definition: AuthoredMapDefinition): AuthoredMapDefinition {
  if (!isRecord(definition)) {
    throw new TypeError("Authored map must be an object.");
  }

  const id = readNonEmptyString(definition.id, "id");
  const label = readNonEmptyString(definition.label, "label");
  const entrance = readHexCoord(definition.entrance, "entrance");
  const goal = readHexCoord(definition.goal, "goal");

  if (toTileId(entrance) === toTileId(goal)) {
    throw new RangeError("Authored map entrance and goal must be different tiles.");
  }

  if (!Array.isArray(definition.tiles)) {
    throw new TypeError("Authored map tiles must be an array.");
  }

  if (definition.tiles.length < MIN_AUTHORED_MAP_TILES || definition.tiles.length > MAX_AUTHORED_MAP_TILES) {
    throw new RangeError(
      `Authored map must contain between ${MIN_AUTHORED_MAP_TILES} and ${MAX_AUTHORED_MAP_TILES} tiles.`
    );
  }

  const tileIds = new Set<string>();
  const tiles = definition.tiles.map((tile, index) => normalizeTileDefinition(tile, index, entrance, goal));

  for (const tile of tiles) {
    const idForTile = toTileId(tile);

    if (tileIds.has(idForTile)) {
      throw new RangeError(`Authored map contains duplicate tile "${idForTile}".`);
    }

    tileIds.add(idForTile);
  }

  const entranceId = toTileId(entrance);
  const goalId = toTileId(goal);

  if (!tileIds.has(entranceId)) {
    throw new RangeError(`Authored map entrance tile "${entranceId}" must be present in tiles.`);
  }

  if (!tileIds.has(goalId)) {
    throw new RangeError(`Authored map goal tile "${goalId}" must be present in tiles.`);
  }

  return {
    id,
    label,
    entrance,
    goal,
    tiles: tiles.sort(compareAuthoredTiles)
  };
}

/** Reads and normalizes one tile entry from JSON-like input. */
function normalizeTileDefinition(
  tile: AuthoredMapTileDefinition,
  index: number,
  entrance: HexCoord,
  goal: HexCoord
): AuthoredMapTileDefinition {
  if (!isRecord(tile)) {
    throw new TypeError(`Authored map tile at index ${index} must be an object.`);
  }

  const normalized = {
    q: readInteger(tile.q, `tiles[${index}].q`),
    r: readInteger(tile.r, `tiles[${index}].r`)
  };
  const isEndpoint = toTileId(normalized) === toTileId(entrance) || toTileId(normalized) === toTileId(goal);

  if (tile.buildable !== undefined && typeof tile.buildable !== "boolean") {
    throw new TypeError(`Authored map tiles[${index}].buildable must be a boolean when provided.`);
  }

  return {
    ...normalized,
    ...(tile.buildable === false || isEndpoint ? { buildable: false } : {})
  };
}

/** Reads an object with integer q/r fields as an axial hex coordinate. */
function readHexCoord(value: unknown, fieldName: string): HexCoord {
  if (!isRecord(value)) {
    throw new TypeError(`Authored map ${fieldName} must be an object with q and r coordinates.`);
  }

  return {
    q: readInteger(value.q, `${fieldName}.q`),
    r: readInteger(value.r, `${fieldName}.r`)
  };
}

/** Reads and trims a required string field. */
function readNonEmptyString(value: unknown, fieldName: string): string {
  if (typeof value !== "string") {
    throw new TypeError(`Authored map ${fieldName} must be a string.`);
  }

  const trimmed = value.trim();

  if (trimmed.length === 0) {
    throw new RangeError(`Authored map ${fieldName} must not be empty.`);
  }

  return trimmed;
}

/** Reads a finite integer coordinate from JSON-like data. */
function readInteger(value: unknown, fieldName: string): number {
  if (!Number.isInteger(value)) {
    throw new TypeError(`Authored map ${fieldName} must be an integer.`);
  }

  return value as number;
}

/** Returns true when a value can be read as a string-keyed object. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Sorts tile definitions for deterministic snapshots and clipboard JSON. */
function compareAuthoredTiles(a: AuthoredMapTileDefinition, b: AuthoredMapTileDefinition): number {
  if (a.q !== b.q) {
    return a.q - b.q;
  }

  return a.r - b.r;
}

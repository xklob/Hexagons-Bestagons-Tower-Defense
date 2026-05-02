/**
 * Builds the starting state used by normal EDHB runs and most tests.
 *
 * This file owns the initial board shape, starting resources, initial wave
 * settings, and the first valid route. It deliberately contains no tick logic;
 * the simulation systems consume the state after it is created.
 */

import { axialToWorld, toTileId } from "../math/hex.js";
import { findPath } from "../simulation/pathing.js";
import type { BoardState, BoardTile, GameState, HexCoord } from "./types.js";

const TILE_SIZE = 32;

/**
 * Creates a fresh mutable game state with a valid default path.
 *
 * The path is computed instead of hard-coded so board changes fail loudly if
 * they accidentally remove all entrance-to-goal routes.
 */
export function createDefaultGameState(): GameState {
  const board = createDefaultBoard();
  const initialPath = findPath(board, board.entranceTileId, board.goalTileId);

  if (initialPath.length === 0) {
    throw new Error("Default board must contain a valid entrance-to-goal path.");
  }

  board.currentPath = initialPath;

  return {
    tick: 0,
    time: 0,
    status: "ready",
    board,
    player: {
      health: 10,
      money: 100
    },
    wave: {
      status: "idle",
      totalEnemies: 3,
      remainingEnemies: 0,
      spawnInterval: 0.75,
      spawnTimer: 0
    },
    enemies: [],
    towers: [],
    projectiles: [],
    damagePackets: [],
    pendingRewards: [],
    notices: [],
    nextEntityNumber: 1
  };
}

/** Creates the small rectangular axial-hex board used by the first simulation slice. */
function createDefaultBoard(): BoardState {
  const tiles: Record<string, BoardTile> = {};

  // Generate a compact q-by-r board; each tile keeps both axial and world-space coordinates.
  for (let q = 0; q <= 4; q += 1) {
    for (let r = 0; r <= 2; r += 1) {
      const coord: HexCoord = { q, r };
      const id = toTileId(coord);

      tiles[id] = {
        id,
        coord,
        center: axialToWorld(coord, TILE_SIZE),
        buildable: true,
        blockedByTowerId: null
      };
    }
  }

  const entranceTileId = toTileId({ q: 0, r: 1 });
  const goalTileId = toTileId({ q: 4, r: 1 });

  const entrance = tiles[entranceTileId];
  const goal = tiles[goalTileId];

  // Entrance and goal remain walkable, but towers cannot be placed on them.
  if (!entrance || !goal) {
    throw new Error("Default board is missing entrance or goal tile.");
  }

  entrance.buildable = false;
  goal.buildable = false;

  return {
    tiles,
    entranceTileId,
    goalTileId,
    currentPath: [],
    pathVersion: 1
  };
}

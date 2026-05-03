/**
 * Builds the starting state used by normal EDHB runs and most tests.
 *
 * This file owns the initial board shape, starting resources, authored wave
 * sequence metadata, and the first valid route. It deliberately contains no
 * tick logic; the simulation systems consume the state after it is created.
 */

import { axialToWorld, toTileId } from "../math/hex.js";
import { findPath } from "../simulation/pathing.js";
import { DEFAULT_GAME_CONTENT } from "./content.js";
import type { BoardState, BoardTile, GameState, HexCoord } from "./types.js";

/**
 * Creates a fresh mutable game state with a valid default path.
 *
 * The path is computed instead of hard-coded so board changes fail loudly if
 * they accidentally remove all entrance-to-goal routes.
 */
export function createDefaultGameState(): GameState {
  const board = createDefaultBoard();
  const initialPath = findPath(board, board.entranceTileId, board.goalTileId);
  const { player, waves } = DEFAULT_GAME_CONTENT;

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
      health: player.health,
      money: player.money
    },
    wave: {
      status: "idle",
      currentWaveIndex: null,
      totalWaves: waves.length,
      remainingEnemies: 0,
      nextSpawnTimer: 0,
      nextWaveTimer: 0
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
  const { board } = DEFAULT_GAME_CONTENT;

  // Generate a compact q-by-r board; each tile keeps both axial and world-space coordinates.
  for (let q = board.qRange.min; q <= board.qRange.max; q += 1) {
    for (let r = board.rRange.min; r <= board.rRange.max; r += 1) {
      const coord: HexCoord = { q, r };
      const id = toTileId(coord);

      tiles[id] = {
        id,
        coord,
        center: axialToWorld(coord, board.tileRadius),
        buildable: true,
        blockedByTowerId: null
      };
    }
  }

  const entranceTileId = toTileId(board.entranceCoord);
  const goalTileId = toTileId(board.goalCoord);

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
    tileRadius: board.tileRadius,
    entranceTileId,
    goalTileId,
    currentPath: [],
    pathVersion: 1
  };
}

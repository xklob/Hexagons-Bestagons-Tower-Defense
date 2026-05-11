/**
 * Shared frontend presentation constants for the Pixi battlefield.
 *
 * This file owns numeric colors, canvas layout measurements, and frame-loop
 * limits used by frontend modules. Gameplay values still come from backend
 * snapshots or public backend constants.
 */

import type { SimulationNoticeCode } from "../index.js";

/** Semantic Pixi color roles used by board drawing code. */
export const COLORS = {
  field: 0x11140f,
  panel: 0x18202f,
  panelMuted: 0x101820,
  panelWarm: 0x2b281d,
  grid: 0x586251,
  gridMuted: 0x343d34,
  path: 0x60a5fa,
  command: 0x2dd4bf,
  commandHover: 0x5eead4,
  commandPressed: 0x14b8a6,
  hackerGreen: 0x39ff14,
  threat: 0xf43f5e,
  enemyFast: 0xf97316,
  enemyShielded: 0x38bdf8,
  enemySupport: 0x2dd4bf,
  enemyBoss: 0xd946ef,
  shieldBase: 0x38bdf8,
  shieldBonus: 0xfacc15,
  projectile: 0xf59e0b,
  wall: 0x8b9a8f,
  text: 0xf8fafc,
  textMuted: 0x94a3b8,
  tile: 0x222a20,
  tileBuildable: 0x263226,
  tileBlocked: 0x43513f,
  entrance: 0x2dd4bf,
  goal: 0xf59e0b,
  disabled: 0x3a4651
} as const;

/** Human-facing copy for machine-readable backend notice codes. */
export const NOTICE_TEXT: Record<SimulationNoticeCode, string> = {
  buildRejectedNoPath: "Build rejected: path would be blocked.",
  buildRejectedOccupiedTile: "Build rejected: enemy occupies that tile.",
  buildRejectedInvalidTile: "Build rejected: tile does not exist.",
  buildRejectedTileUnavailable: "Build rejected: tile is unavailable.",
  buildRejectedInsufficientMoney: "Build rejected: not enough money.",
  runAlreadyStarted: "Run has already started.",
  sellRejectedInvalidTile: "Sell rejected: tile does not exist.",
  sellRejectedNoTower: "Sell rejected: no tower on that tile.",
  sellRejectedRunTerminal: "Sell rejected: run is already complete.",
  upgradeRejectedInvalidTower: "Upgrade rejected: tower does not exist.",
  upgradeRejectedMaxLevel: "Upgrade rejected: tower is already max level.",
  upgradeRejectedInsufficientMoney: "Upgrade rejected: not enough money.",
  upgradeRejectedRunTerminal: "Upgrade rejected: run is already complete.",
  convertRejectedInvalidTower: "Conversion rejected: tower does not exist.",
  convertRejectedNotWall: "Conversion rejected: selected tower is not a wall.",
  convertRejectedInvalidTarget: "Conversion rejected: target tower is invalid.",
  convertRejectedInsufficientMoney: "Conversion rejected: not enough money.",
  convertRejectedRunTerminal: "Conversion rejected: run is already complete.",
  targetingRejectedInvalidTower: "Targeting rejected: tower does not exist.",
  targetingRejectedUnsupportedTower: "Targeting rejected: this tower does not attack.",
  targetingRejectedRunTerminal: "Targeting rejected: run is already complete.",
  targetingRejectedInvalidMode: "Targeting rejected: target mode is invalid."
};

/** Browser-loop catch-up cap that prevents one long frame from simulating too much time. */
export const MAX_FRAME_CATCHUP_SECONDS = 0.25;

/** Board viewport fitting constants used to keep generated and authored boards visible. */
export const BOARD_VIEWPORT_COMPACT_PADDING = 18;
export const BOARD_VIEWPORT_PADDING = 30;
export const BOARD_LAYOUT_MIN_SCALE = 0.1;
export const BOARD_RENDER_TILE_RADIUS_SCALE = 0.92;

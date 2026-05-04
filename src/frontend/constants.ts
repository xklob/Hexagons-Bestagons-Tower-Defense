/**
 * Shared frontend presentation constants for the Pixi canvas starter.
 *
 * This file owns numeric colors, canvas layout measurements, frame-loop limits,
 * and browser-authored-map URLs used by frontend modules. Gameplay values still
 * come from backend snapshots or public backend constants.
 */

import type { SimulationNoticeCode } from "../index.js";

/** Semantic Pixi color roles used by board and HUD drawing code. */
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
  threat: 0xf43f5e,
  projectile: 0xf59e0b,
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
  upgradeRejectedRunTerminal: "Upgrade rejected: run is already complete."
};

/** Browser-loop catch-up cap that prevents one long frame from simulating too much time. */
export const MAX_FRAME_CATCHUP_SECONDS = 0.25;

/** Shared Pixi UI button and panel measurements. */
export const CONTROL_BUTTON_WIDTH = 92;
export const BUILD_BUTTON_WIDTH = 156;
export const TOWER_ACTION_BUTTON_WIDTH = 128;
export const TOWER_PICKER_BUTTON_WIDTH = 58;
export const SETUP_SHAPE_BUTTON_WIDTH = 78;
export const SETUP_RADIUS_BUTTON_WIDTH = 42;
export const SETUP_MODE_BUTTON_WIDTH = 84;
export const SETUP_SMALL_BUTTON_WIDTH = 84;
export const EDITOR_TOOL_BUTTON_WIDTH = 82;
export const BUTTON_HEIGHT = 36;
export const BUTTON_GAP = 8;
export const TOWER_PICKER_Y_OFFSET = 104;
export const TOWER_STAT_GRID_GAP = 18;
export const COMPACT_TOWER_STAT_GRID_GAP = 10;
export const COMPACT_TOWER_STAT_GRID_COLUMNS = 2;
export const COMPACT_TOWER_STAT_GRID_ROW_GAP = 17;
export const HUD_MARGIN = 16;
export const HUD_CONTENT_PADDING = 16;
export const HUD_PANEL_GAP = 12;
export const PANEL_RADIUS = 8;
export const PROGRESS_HEIGHT = 14;

/** Local-only Vite API route for writing checked-in authored map JSON files. */
export const PROJECT_AUTHORED_MAPS_API_BASE = "/__edhb/authored-maps";

/** Static browser-facing authored-map index URL served from `assets/authored-maps/`. */
export const PROJECT_AUTHORED_MAPS_INDEX_URL = "/authored-maps/index.json";

/** Static route prefix for individual checked-in authored-map JSON files. */
export const PROJECT_AUTHORED_MAPS_ROUTE = "/authored-maps/";

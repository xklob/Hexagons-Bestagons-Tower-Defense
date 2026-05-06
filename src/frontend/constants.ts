/**
 * Shared frontend presentation constants for the Pixi canvas starter.
 *
 * This file owns numeric colors, canvas layout measurements, responsive HUD
 * geometry values, and frame-loop limits used by frontend modules. Gameplay
 * values still come from backend snapshots or public backend constants.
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
  enemyFast: 0xf97316,
  enemyShielded: 0x38bdf8,
  enemySupport: 0x2dd4bf,
  enemyBoss: 0xd946ef,
  shieldBase: 0x38bdf8,
  shieldBonus: 0xfacc15,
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
  upgradeRejectedRunTerminal: "Upgrade rejected: run is already complete.",
  targetingRejectedInvalidTower: "Targeting rejected: tower does not exist.",
  targetingRejectedUnsupportedTower: "Targeting rejected: boost towers do not attack.",
  targetingRejectedRunTerminal: "Targeting rejected: run is already complete.",
  targetingRejectedInvalidMode: "Targeting rejected: target mode is invalid.",
  targetingRejectedInvalidPriority: "Targeting rejected: priority order is invalid."
};

/** Browser-loop catch-up cap that prevents one long frame from simulating too much time. */
export const MAX_FRAME_CATCHUP_SECONDS = 0.25;

/** Shared Pixi UI button and panel measurements. */
export const CONTROL_BUTTON_WIDTH = 92;
export const BUILD_BUTTON_WIDTH = 156;
export const TOWER_ACTION_BUTTON_WIDTH = 128;
export const TARGET_MODE_SELECT_HEIGHT = 34;
export const TARGET_PRIORITY_ROW_BUTTON_WIDTH = 150;
export const TARGET_PRIORITY_ROW_BUTTON_HEIGHT = 22;
export const TARGET_PRIORITY_ROW_GAP = 2;
export const TARGET_PRIORITY_STEP_BUTTON_WIDTH = 50;
export const TOWER_PICKER_BUTTON_WIDTH = 58;
export const SETUP_SHAPE_BUTTON_WIDTH = 78;
export const SETUP_RADIUS_BUTTON_WIDTH = 42;
export const SETUP_MODE_BUTTON_WIDTH = 84;
export const SETUP_SMALL_BUTTON_WIDTH = 84;
export const EDITOR_TOOL_BUTTON_WIDTH = 82;
export const BUTTON_HEIGHT = 36;
export const BUTTON_GAP = 8;
export const TOWER_PICKER_Y_OFFSET = 104;
export const COMPACT_TOWER_STAT_GRID_COLUMNS = 2;
export const COMPACT_TOWER_STAT_GRID_ROW_GAP = 17;
export const HUD_MARGIN = 16;
export const HUD_CONTENT_PADDING = 16;
export const HUD_PANEL_GAP = 12;
export const PANEL_RADIUS = 8;
export const PROGRESS_HEIGHT = 14;

/** Responsive HUD breakpoints and top-bar heights. */
export const HUD_COMPACT_BREAKPOINT = 760;
export const HUD_NARROW_DESKTOP_BREAKPOINT = 1040;
export const HUD_COMPACT_TOP_PANEL_HEIGHT = 216;
export const HUD_NARROW_DESKTOP_TOP_PANEL_HEIGHT = 150;
export const HUD_DESKTOP_TOP_PANEL_HEIGHT = 104;
export const HUD_TOP_PANEL_HEIGHT_TRIM = 4;

/** Compact HUD stacking measurements. */
export const HUD_COMPACT_NOTICE_GAP = 10;
export const HUD_COMPACT_SELECTED_GAP = 10;
export const HUD_COMPACT_MIN_BOARD_HEIGHT = 138;
export const HUD_COMPACT_PREFERRED_SELECTED_HEIGHT = 388;
export const HUD_COMPACT_MIN_SELECTED_HEIGHT = 320;
export const HUD_COMPACT_MIN_SELECTED_BOARD_HEIGHT = 94;
export const HUD_COMPACT_PREFERRED_SELECTED_STACK_HEIGHT = 428;
export const HUD_COMPACT_MIN_SELECTED_STACK_HEIGHT = 388;
export const HUD_COMPACT_SELECTED_INFO_PANEL_HEIGHT = 138;

/** Shared panel sizing values used by responsive HUD geometry. */
export const HUD_NOTICE_HEIGHT = 42;
export const HUD_SELECTED_PANEL_WIDTH = 300;
export const HUD_SELECTED_PANEL_SPLIT_GAP = 10;
export const HUD_SELECTED_INFO_PANEL_HEIGHT = 196;
export const HUD_SELECTED_ACTION_PANEL_HEIGHT = 306;
export const HUD_SELECTED_PANEL_MIN_HEIGHT = 340;
export const HUD_SELECTED_PANEL_MAX_HEIGHT = 380;
export const HUD_SELECTED_PANEL_BOTTOM_RESERVE = 74;
export const HUD_NOTICE_BOTTOM_OFFSET = 58;
export const HUD_NOTICE_MIN_WIDTH = 220;
export const HUD_BOARD_VIEWPORT_MIN_SIZE = 180;

/** Control and progress-bar offsets inside the responsive HUD top panel. */
export const HUD_COMPACT_CONTROLS_Y = 82;
export const HUD_COMPACT_PROGRESS_MIN_WIDTH = 120;
export const HUD_COMPACT_PROGRESS_RIGHT_RESERVE = 88;
export const HUD_COMPACT_PROGRESS_X_OFFSET = 14;
export const HUD_COMPACT_PROGRESS_Y = 184;
export const HUD_DESKTOP_PROGRESS_WIDTH = 220;
export const HUD_DESKTOP_PROGRESS_X_OFFSET = 390;
export const HUD_DESKTOP_PROGRESS_Y = 72;

/** Board viewport fitting constants used to keep generated and authored boards visible. */
export const BOARD_VIEWPORT_COMPACT_PADDING = 18;
export const BOARD_VIEWPORT_PADDING = 30;
export const BOARD_LAYOUT_MIN_SCALE = 0.1;
export const BOARD_RENDER_TILE_RADIUS_SCALE = 0.92;

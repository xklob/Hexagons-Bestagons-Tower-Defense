/**
 * Package barrel for EDHB's headless simulation core.
 *
 * Importers should be able to reach the public run controller, default state
 * factory, snapshot builder, selected low-level helpers, constants, and shared
 * types from this single module instead of depending on internal file layout.
 */

export { FIXED_DT, TICK_RATE } from "./simulation/constants.js";
export { RunController } from "./game/RunController.js";
export { createDefaultGameState } from "./game/createDefaultGameState.js";
export { buildSnapshot } from "./game/snapshot.js";
export { runScenario } from "./game/scenario.js";
export { findPath } from "./simulation/pathing.js";
export { findSegmentCircleIntersection } from "./simulation/collision.js";
export type {
  ScenarioCommand,
  ScenarioDefinition,
  ScenarioResult,
  ScenarioTraceFrame
} from "./game/scenario.js";
export type {
  BoardState,
  BoardSnapshot,
  BoardTile,
  BoardTileSnapshot,
  EnemySnapshot,
  EnemyState,
  GameCommand,
  GameState,
  HexCoord,
  ProjectileState,
  ProjectileSnapshot,
  RunSnapshot,
  SimulationNotice,
  SimulationNoticeCode,
  TileId,
  TowerState,
  TowerSnapshot,
  Vec2
} from "./game/types.js";

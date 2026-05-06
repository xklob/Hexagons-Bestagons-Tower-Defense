/**
 * Package barrel for EDHB's headless simulation core.
 *
 * Importers should be able to reach the public run controller, default state
 * factory, snapshot builder, selected low-level helpers, constants, and shared
 * types from this single module instead of depending on internal file layout.
 */

export { FIXED_DT, TICK_RATE } from "./backend/simulation/constants.js";
export { RunController } from "./backend/game/RunController.js";
export {
  createDefaultGameState,
  createGameState,
  createGameStateFromAuthoredMap
} from "./backend/game/createDefaultGameState.js";
export {
  createAuthoredBoard,
  MAX_AUTHORED_MAP_TILES,
  MIN_AUTHORED_MAP_TILES,
  parseAuthoredMapJson,
  stringifyAuthoredMapDefinition,
  validateAuthoredMapCatalog,
  validateAuthoredMapDefinition
} from "./backend/game/authoredMaps.js";
export {
  createGeneratedBoard,
  DEFAULT_MAP_GENERATION_SETTINGS,
  isMapShape,
  MAP_RADIUS_LIMITS,
  normalizeMapGenerationSettings
} from "./backend/game/mapGeneration.js";
export { buildSnapshot } from "./backend/game/snapshot.js";
export {
  createDefaultTowerTargeting,
  DEFAULT_ENEMY_TYPE_PRIORITY,
  isTowerTargetMode,
  isValidEnemyTypePriorityOrder,
  TOWER_TARGET_MODES
} from "./backend/game/towerTargeting.js";
export { runScenario } from "./backend/game/scenario.js";
export { findPath } from "./backend/simulation/pathing.js";
export { findSegmentCircleIntersection } from "./backend/simulation/collision.js";
export type {
  ScenarioCommand,
  ScenarioDefinition,
  ScenarioResult,
  ScenarioTraceFrame
} from "./backend/game/scenario.js";
export type {
  AuthoredMapDefinition,
  AuthoredMapTileDefinition,
  BoardMapSource,
  BoardState,
  BoardSnapshot,
  BoardTile,
  BoardTileSnapshot,
  BoostAttackDefinition,
  BuildTowerCommand,
  BulletAttackDefinition,
  CombatEffectKind,
  CombatEffectSnapshot,
  CombatEffectState,
  EnemyTypeId,
  EnemySnapshot,
  EnemyState,
  EnemySupportShieldState,
  EntityId,
  GameCommand,
  GameState,
  HexCoord,
  LaserAttackDefinition,
  MapGenerationSettings,
  MapShape,
  MissileAttackDefinition,
  ProjectileState,
  ProjectileSnapshot,
  ProjectileKind,
  RunSnapshot,
  RunStatus,
  SellTowerCommand,
  SetTowerTargetModeCommand,
  SetTowerTargetPriorityOrderCommand,
  SimulationNotice,
  SimulationNoticeCode,
  StartRunCommand,
  SupportShieldGrantState,
  TileId,
  TowerAttackDefinition,
  TowerAttackKind,
  TowerCatalogEntrySnapshot,
  TowerTargetingState,
  TowerTargetMode,
  TowerTypeId,
  TowerState,
  TowerSnapshot,
  TowerUpgradePreviewSnapshot,
  UpgradeTowerCommand,
  Vec2,
  WaveCompositionEntrySnapshot,
  WaveId,
  WaveSnapshot,
  WaveStatus
} from "./backend/game/types.js";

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
  CAMPAIGN_LEVELS,
  CAMPAIGN_LEVEL_COUNT,
  CAMPAIGN_WAVES_PER_LEVEL,
  createGameStateFromCampaignLevel,
  getCampaignLevelDefinition
} from "./backend/game/campaign.js";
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
  isTowerTargetMode,
  TOWER_TARGET_MODES
} from "./backend/game/towerTargeting.js";
export { runScenario } from "./backend/game/scenario.js";
export { findPath } from "./backend/simulation/pathing.js";
export { findSegmentCircleIntersection } from "./backend/simulation/collision.js";
export type {
  GameStateCreationOptions
} from "./backend/game/createDefaultGameState.js";
export type {
  CampaignLevelDefinition
} from "./backend/game/campaign.js";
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
  CampaignRunSnapshot,
  CampaignRunState,
  CombatEffectKind,
  CombatEffectSnapshot,
  CombatEffectState,
  ConvertWallCommand,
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
  RegularTowerTypeId,
  RunSnapshot,
  RunStatus,
  SellTowerCommand,
  SetTowerTargetModeCommand,
  SimulationNotice,
  SimulationNoticeCode,
  StartRunCommand,
  SupportShieldGrantState,
  TileId,
  TowerAttackDefinition,
  TowerAttackKind,
  TowerCatalogEntrySnapshot,
  TowerConversionOptionSnapshot,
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

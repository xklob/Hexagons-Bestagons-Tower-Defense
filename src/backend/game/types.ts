/**
 * Shared data model for the headless EDHB simulation.
 *
 * This file does not run simulation logic. It names the state records,
 * command shapes, notice codes, and read-only snapshot shapes that the rest
 * of the codebase passes around. The runtime systems mutate `GameState`,
 * while external callers are expected to enqueue `GameCommand` values and
 * inspect `RunSnapshot` values.
 */

/** Stable string identifier for any runtime entity such as an enemy, tower, or projectile. */
export type EntityId = string;

/** Stable string identifier for a board tile, currently encoded from axial hex coordinates. */
export type TileId = string;

/** Supported tower catalog entries for the current simulation slice. */
export type TowerTypeId = "basic" | "laser" | "missile" | "boost" | "wall";

/** Tower ids that can attack or support after direct builds or wall conversion. */
export type RegularTowerTypeId = Exclude<TowerTypeId, "wall">;

/** High-level behavior family for one tower definition or placed tower. */
export type TowerAttackKind = "bullet" | "laser" | "missile" | "boost" | "wall";

/** Projectile behavior families that can travel through the simulation. */
export type ProjectileKind = "bullet" | "missile";

/** Short-lived combat visuals exposed to renderers without giving them game-rule authority. */
export type CombatEffectKind = "laser" | "explosion";

/** Supported enemy catalog entries for the current simulation slice. */
export type EnemyTypeId = "drone" | "fast" | "shielded" | "support" | "boss";

/** Supported ways an attacking tower can choose an enemy from its in-range candidates. */
export type TowerTargetMode =
  | "farthestAlongPath"
  | "earliestAlongPath"
  | "nearestToTower"
  | "farthestFromTower"
  | "weakest"
  | "strongest";

/** Stable string identifier for one authored wave in the default wave library. */
export type WaveId = string;

/** Coarse run lifecycle visible to callers through snapshots. */
export type RunStatus = "ready" | "running" | "won" | "lost";

/** Public shape names callers can request from the deterministic map generator. */
export type MapShape = "square" | "hexagon" | "spiral";

/** Public settings used to create one generated board before a run starts. */
export interface MapGenerationSettings {
  shape: MapShape;
  radius: number;
}

/** Single authored map tile entry in JSON-friendly coordinate form. */
export interface AuthoredMapTileDefinition {
  q: number;
  r: number;
  buildable?: boolean;
}

/** Public custom map definition that can be validated and turned into a playable board. */
export interface AuthoredMapDefinition {
  id: string;
  label: string;
  entrance: HexCoord;
  goal: HexCoord;
  tiles: readonly AuthoredMapTileDefinition[];
}

/** Describes whether a board came from generated settings or authored map content. */
export type BoardMapSource =
  | {
      kind: "generated";
      label: string;
      settings: MapGenerationSettings;
    }
  | {
      kind: "authored";
      id: string;
      label: string;
    };

/** Two-dimensional point or vector in world-space units. */
export interface Vec2 {
  x: number;
  y: number;
}

/** Axial hex-grid coordinate where `q` and `r` are the two stored hex axes. */
export interface HexCoord {
  q: number;
  r: number;
}

/** Single board cell, including both grid identity and world-space placement. */
export interface BoardTile {
  id: TileId;
  coord: HexCoord;
  center: Vec2;
  buildable: boolean;
  blockedByTowerId: EntityId | null;
}

/** Complete board topology plus the currently valid spawn-to-goal route. */
export interface BoardState {
  mapSource: BoardMapSource;
  mapSettings: MapGenerationSettings | null;
  tiles: Record<TileId, BoardTile>;
  tileRadius: number;
  entranceTileId: TileId;
  goalTileId: TileId;
  currentPath: TileId[];
  pathVersion: number;
}

/** Player-owned resources that ordered simulation systems can spend or reduce. */
export interface PlayerState {
  health: number;
  money: number;
}

/** One source-linked bonus shield stack granted by a support enemy. */
export interface SupportShieldGrantState {
  sourceEnemyId: EntityId;
  hp: number;
  maxHp: number;
}

/** Support-shield aura stats copied onto enemies that can grant bonus shields. */
export interface EnemySupportShieldState {
  radius: number;
  bonusShield: number;
}

/** Mutable enemy record used by movement, collision, damage, cleanup, and snapshot systems. */
export interface EnemyState {
  id: EntityId;
  enemyType: EnemyTypeId;
  position: Vec2;
  currentTileId: TileId;
  route: TileId[];
  routeIndex: number;
  hp: number;
  maxHp: number;
  speed: number;
  radius: number;
  reward: number;
  leakDamage: number;
  baseShieldHp: number;
  baseShieldMax: number;
  supportShieldGrants: SupportShieldGrantState[];
  supportShield: EnemySupportShieldState | null;
  dead: boolean;
  reachedGoal: boolean;
}

/** Projectile stats for towers that launch a normal non-homing bullet. */
export interface BulletAttackDefinition {
  kind: "bullet";
  damage: number;
  projectileSpeed: number;
  projectileRadius: number;
  projectileMaxAge: number;
}

/** Beam stats for towers that instantly pierce every enemy along a line. */
export interface LaserAttackDefinition {
  kind: "laser";
  damage: number;
  beamWidth: number;
}

/** Projectile and splash stats for towers that launch exploding missiles. */
export interface MissileAttackDefinition {
  kind: "missile";
  damage: number;
  projectileSpeed: number;
  projectileRadius: number;
  projectileMaxAge: number;
  /** Maximum missile steering angle in radians per second after launch. */
  projectileTurnRate: number;
  splashRadius: number;
}

/** Support stats for towers that boost nearby non-boost towers. */
export interface BoostAttackDefinition {
  kind: "boost";
  fireRateMultiplier: number;
}

/** Non-attacking blocker behavior for cheap placed walls. */
export interface WallAttackDefinition {
  kind: "wall";
}

/** Complete attack behavior attached to a tower definition or placed tower. */
export type TowerAttackDefinition =
  | BulletAttackDefinition
  | LaserAttackDefinition
  | MissileAttackDefinition
  | BoostAttackDefinition
  | WallAttackDefinition;

/** Per-placed-tower targeting settings used only by attacking towers. */
export interface TowerTargetingState {
  mode: TowerTargetMode;
}

/** Mutable tower record used for targeting, cooldown timing, attacks, and support auras. */
export interface TowerState {
  id: EntityId;
  towerType: TowerTypeId;
  tileId: TileId;
  position: Vec2;
  level: number;
  totalInvested: number;
  range: number;
  fireRate: number;
  cooldownRemaining: number;
  attack: TowerAttackDefinition;
  targeting: TowerTargetingState | null;
}

/** Free-moving projectile record used by projectile movement, steering, collision, and cleanup. */
export interface ProjectileState {
  id: EntityId;
  sourceTowerId: EntityId;
  projectileType: ProjectileKind;
  /** Sticky enemy id for homing missiles; bullets use null because they never steer after launch. */
  targetEnemyId: EntityId | null;
  position: Vec2;
  previousPosition: Vec2;
  velocity: Vec2;
  /** Per-projectile maximum steering angle in radians per second; bullets use null. */
  turnRate: number | null;
  radius: number;
  damage: number;
  age: number;
  maxAge: number;
  splashRadius?: number;
  destroyed: boolean;
}

/** Short-lived line effect produced by a laser attack. */
export interface LaserCombatEffectState {
  id: EntityId;
  effectType: "laser";
  sourceTowerId: EntityId;
  start: Vec2;
  end: Vec2;
  width: number;
  age: number;
  maxAge: number;
}

/** Short-lived radial effect produced by a missile explosion. */
export interface ExplosionCombatEffectState {
  id: EntityId;
  effectType: "explosion";
  sourceTowerId: EntityId;
  position: Vec2;
  radius: number;
  age: number;
  maxAge: number;
}

/** All transient combat effects that renderers may draw for feedback. */
export type CombatEffectState = LaserCombatEffectState | ExplosionCombatEffectState;

/** Coarse wave-sequence lifecycle visible through snapshots. */
export type WaveStatus = "idle" | "waiting" | "spawning" | "complete";

/** Tracks the authored wave sequence and timers for the active run. */
export interface WaveState {
  status: WaveStatus;
  currentWaveIndex: number | null;
  currentSpawnGroupIndex: number;
  totalWaves: number;
  remainingEnemies: number;
  remainingGroupEnemies: number;
  nextSpawnTimer: number;
  nextWaveTimer: number;
}

/** Deferred damage event produced by collision and consumed by the damage system. */
export interface DamagePacket {
  sourceId: EntityId;
  targetId: EntityId;
  amount: number;
}

/** Deferred money award produced by kills and consumed by the reward system. */
export interface RewardPacket {
  sourceId: EntityId;
  amount: number;
}

/** Machine-readable notice codes emitted when a command cannot be applied. */
export type SimulationNoticeCode =
  | "buildRejectedNoPath"
  | "buildRejectedOccupiedTile"
  | "buildRejectedInvalidTile"
  | "buildRejectedTileUnavailable"
  | "buildRejectedInsufficientMoney"
  | "runAlreadyStarted"
  | "sellRejectedInvalidTile"
  | "sellRejectedNoTower"
  | "sellRejectedRunTerminal"
  | "upgradeRejectedInvalidTower"
  | "upgradeRejectedMaxLevel"
  | "upgradeRejectedInsufficientMoney"
  | "upgradeRejectedRunTerminal"
  | "convertRejectedInvalidTower"
  | "convertRejectedNotWall"
  | "convertRejectedInvalidTarget"
  | "convertRejectedInsufficientMoney"
  | "convertRejectedRunTerminal"
  | "targetingRejectedInvalidTower"
  | "targetingRejectedUnsupportedTower"
  | "targetingRejectedRunTerminal"
  | "targetingRejectedInvalidMode";

/** Structured feedback for rejected commands or blocked simulation actions. */
export interface SimulationNotice {
  code: SimulationNoticeCode;
  tick: number;
  commandId?: string;
  tileId?: TileId;
  towerId?: EntityId;
}

/** Authoritative mutable state owned by the simulation tick pipeline. */
export interface GameState {
  tick: number;
  time: number;
  status: RunStatus;
  board: BoardState;
  player: PlayerState;
  wave: WaveState;
  enemies: EnemyState[];
  towers: TowerState[];
  projectiles: ProjectileState[];
  combatEffects: CombatEffectState[];
  damagePackets: DamagePacket[];
  pendingRewards: RewardPacket[];
  notices: SimulationNotice[];
  nextEntityNumber: number;
}

/** Caller command requesting a tower placement on a specific tile. */
export interface BuildTowerCommand {
  type: "buildTower";
  tileId: TileId;
  towerType?: TowerTypeId;
  commandId?: string;
}

/** Caller command requesting that the authored wave sequence begin. */
export interface StartRunCommand {
  type: "startRun";
  commandId?: string;
}

/** Caller command requesting that a placed tower be removed from a tile for a partial refund. */
export interface SellTowerCommand {
  type: "sellTower";
  tileId: TileId;
  commandId?: string;
}

/** Caller command requesting that one placed tower advance to its next upgrade level. */
export interface UpgradeTowerCommand {
  type: "upgradeTower";
  towerId: EntityId;
  commandId?: string;
}

/** Caller command requesting that a placed wall become one regular tower type. */
export interface ConvertWallCommand {
  type: "convertWall";
  towerId: EntityId;
  targetTowerType: RegularTowerTypeId;
  commandId?: string;
}

/** Caller command requesting that one placed tower change its target-selection mode. */
export interface SetTowerTargetModeCommand {
  type: "setTowerTargetMode";
  towerId: EntityId;
  mode: TowerTargetMode;
  commandId?: string;
}

/** All command shapes that the public run controller can enqueue. */
export type GameCommand =
  | BuildTowerCommand
  | StartRunCommand
  | SellTowerCommand
  | UpgradeTowerCommand
  | ConvertWallCommand
  | SetTowerTargetModeCommand;

/** Copy-safe board tile view exposed in snapshots. */
export interface BoardTileSnapshot {
  id: TileId;
  coord: HexCoord;
  center: Vec2;
  buildable: boolean;
  blocked: boolean;
}

/** Copy-safe board view exposed in snapshots. */
export interface BoardSnapshot {
  mapSource: BoardMapSource;
  mapSettings: MapGenerationSettings | null;
  tileRadius: number;
  entranceTileId: TileId;
  goalTileId: TileId;
  currentPath: TileId[];
  pathVersion: number;
  tiles: BoardTileSnapshot[];
}

/** Copy-safe enemy view exposed in snapshots. */
export interface EnemySnapshot {
  id: EntityId;
  enemyType: EnemyTypeId;
  position: Vec2;
  currentTileId: TileId;
  route: TileId[];
  routeIndex: number;
  hp: number;
  maxHp: number;
  radius: number;
  baseShieldHp: number;
  baseShieldMax: number;
  bonusShieldHp: number;
  bonusShieldMax: number;
  supportShieldRadius: number | null;
  dead: boolean;
  reachedGoal: boolean;
}

/** Copy-safe tower view exposed in snapshots. */
export interface TowerSnapshot {
  id: EntityId;
  towerType: TowerTypeId;
  tileId: TileId;
  position: Vec2;
  level: number;
  maxLevel: number;
  totalInvested: number;
  range: number;
  fireRate: number;
  effectiveFireRate: number;
  attackKind: TowerAttackKind;
  damage: number | null;
  projectileSpeed: number | null;
  projectileRadius: number | null;
  projectileMaxAge: number | null;
  projectileTurnRate: number | null;
  beamWidth: number | null;
  splashRadius: number | null;
  fireRateMultiplier: number | null;
  cooldownRemaining: number;
  sellRefund: number;
  upgradeCost: number | null;
  canAffordUpgrade: boolean;
  nextUpgradePreview: TowerUpgradePreviewSnapshot | null;
  conversionOptions: TowerConversionOptionSnapshot[];
  targeting: TowerTargetingState | null;
}

/** Snapshot option describing one regular tower a selected wall can become. */
export interface TowerConversionOptionSnapshot {
  targetTowerType: RegularTowerTypeId;
  cost: number;
  canAfford: boolean;
}

/** Snapshot of the next upgrade level shown by renderer-side tower inspection UI. */
export interface TowerUpgradePreviewSnapshot {
  level: number;
  cost: number;
  range: number;
  fireRate: number;
  effectiveFireRate: number;
  damage: number | null;
  fireRateMultiplier: number | null;
}

/** Copy-safe projectile view exposed in snapshots. */
export interface ProjectileSnapshot {
  id: EntityId;
  projectileType: ProjectileKind;
  targetEnemyId: EntityId | null;
  position: Vec2;
  previousPosition: Vec2;
  velocity: Vec2;
  radius: number;
  splashRadius: number | null;
  destroyed: boolean;
}

/** Copy-safe line effect view exposed for rendering laser attacks. */
export interface LaserCombatEffectSnapshot {
  id: EntityId;
  effectType: "laser";
  sourceTowerId: EntityId;
  start: Vec2;
  end: Vec2;
  width: number;
  progressRatio: number;
}

/** Copy-safe radial effect view exposed for rendering missile explosions. */
export interface ExplosionCombatEffectSnapshot {
  id: EntityId;
  effectType: "explosion";
  sourceTowerId: EntityId;
  position: Vec2;
  radius: number;
  progressRatio: number;
}

/** All transient combat effect snapshots available to renderers. */
export type CombatEffectSnapshot = LaserCombatEffectSnapshot | ExplosionCombatEffectSnapshot;

/** Copy-safe tower catalog entry exposed so UI can describe available builds. */
export interface TowerCatalogEntrySnapshot {
  towerType: TowerTypeId;
  attackKind: TowerAttackKind;
  cost: number;
  range: number;
  fireRate: number;
  damage: number | null;
  projectileSpeed: number | null;
  projectileRadius: number | null;
  projectileMaxAge: number | null;
  projectileTurnRate: number | null;
  beamWidth: number | null;
  splashRadius: number | null;
  fireRateMultiplier: number | null;
  canAfford: boolean;
}

/** Enemy-type count summary for one authored wave exposed to UI readouts. */
export interface WaveCompositionEntrySnapshot {
  enemyType: EnemyTypeId;
  enemyCount: number;
}

/** Copy-safe wave-sequence debug view exposed in snapshots. */
export interface WaveSnapshot {
  status: WaveStatus;
  currentWaveId: WaveId | null;
  currentWaveLabel: string | null;
  currentWaveIndex: number | null;
  currentWaveNumber: number | null;
  currentWaveComposition: WaveCompositionEntrySnapshot[];
  nextWaveId: WaveId | null;
  nextWaveLabel: string | null;
  nextWaveNumber: number | null;
  nextWaveComposition: WaveCompositionEntrySnapshot[];
  totalWaves: number;
  remainingEnemies: number;
  nextSpawnIn: number;
  nextWaveIn: number;
  currentWaveEnemyCount: number | null;
  spawnedEnemyCount: number;
  clearedEnemyCount: number;
  progressRatio: number;
}

/** Complete immutable-facing view returned to external callers after each tick. */
export interface RunSnapshot {
  tick: number;
  time: number;
  status: RunStatus;
  health: number;
  money: number;
  wave: WaveSnapshot;
  board: BoardSnapshot;
  enemies: EnemySnapshot[];
  towers: TowerSnapshot[];
  towerCatalog: TowerCatalogEntrySnapshot[];
  projectiles: ProjectileSnapshot[];
  combatEffects: CombatEffectSnapshot[];
  notices: SimulationNotice[];
}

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
export type TowerTypeId = "starter";

/** Supported enemy catalog entries for the current simulation slice. */
export type EnemyTypeId = "drone";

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
  mapSettings: MapGenerationSettings;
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
  dead: boolean;
  reachedGoal: boolean;
}

/** Mutable tower record used for targeting, cooldown timing, and projectile creation. */
export interface TowerState {
  id: EntityId;
  towerType: TowerTypeId;
  tileId: TileId;
  position: Vec2;
  range: number;
  fireRate: number;
  cooldownRemaining: number;
  projectileSpeed: number;
  projectileRadius: number;
  projectileMaxAge: number;
  damage: number;
}

/** Free-moving projectile record; shots are not homing once created. */
export interface ProjectileState {
  id: EntityId;
  sourceTowerId: EntityId;
  position: Vec2;
  previousPosition: Vec2;
  velocity: Vec2;
  radius: number;
  damage: number;
  age: number;
  maxAge: number;
  destroyed: boolean;
}

/** Coarse wave-sequence lifecycle visible through snapshots. */
export type WaveStatus = "idle" | "waiting" | "spawning" | "complete";

/** Tracks the authored wave sequence and timers for the active run. */
export interface WaveState {
  status: WaveStatus;
  currentWaveIndex: number | null;
  totalWaves: number;
  remainingEnemies: number;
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
  | "runAlreadyStarted";

/** Structured feedback for rejected commands or blocked simulation actions. */
export interface SimulationNotice {
  code: SimulationNoticeCode;
  tick: number;
  commandId?: string;
  tileId?: TileId;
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

/** All command shapes that the public run controller can enqueue. */
export type GameCommand = BuildTowerCommand | StartRunCommand;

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
  mapSettings: MapGenerationSettings;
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
  dead: boolean;
  reachedGoal: boolean;
}

/** Copy-safe tower view exposed in snapshots. */
export interface TowerSnapshot {
  id: EntityId;
  towerType: TowerTypeId;
  tileId: TileId;
  position: Vec2;
  range: number;
  cooldownRemaining: number;
}

/** Copy-safe projectile view exposed in snapshots. */
export interface ProjectileSnapshot {
  id: EntityId;
  position: Vec2;
  previousPosition: Vec2;
  velocity: Vec2;
  radius: number;
  destroyed: boolean;
}

/** Copy-safe tower catalog entry exposed so UI can describe available builds. */
export interface TowerCatalogEntrySnapshot {
  towerType: TowerTypeId;
  cost: number;
  range: number;
  fireRate: number;
  damage: number;
  projectileSpeed: number;
  projectileRadius: number;
  projectileMaxAge: number;
  canAfford: boolean;
}

/** Copy-safe wave-sequence debug view exposed in snapshots. */
export interface WaveSnapshot {
  status: WaveStatus;
  currentWaveId: WaveId | null;
  currentWaveLabel: string | null;
  currentWaveIndex: number | null;
  currentWaveNumber: number | null;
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
  notices: SimulationNotice[];
}

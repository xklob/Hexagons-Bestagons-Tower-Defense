export type EntityId = string;
export type TileId = string;
export type TowerTypeId = "starter";
export type EnemyTypeId = "drone";
export type RunStatus = "ready" | "running" | "won" | "lost";

export interface Vec2 {
  x: number;
  y: number;
}

export interface HexCoord {
  q: number;
  r: number;
}

export interface BoardTile {
  id: TileId;
  coord: HexCoord;
  center: Vec2;
  buildable: boolean;
  blockedByTowerId: EntityId | null;
}

export interface BoardState {
  tiles: Record<TileId, BoardTile>;
  entranceTileId: TileId;
  goalTileId: TileId;
  currentPath: TileId[];
  pathVersion: number;
}

export interface PlayerState {
  health: number;
  money: number;
}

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
  damage: number;
}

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

export interface WaveState {
  status: "idle" | "spawning" | "complete";
  totalEnemies: number;
  remainingEnemies: number;
  spawnInterval: number;
  spawnTimer: number;
}

export interface DamagePacket {
  sourceId: EntityId;
  targetId: EntityId;
  amount: number;
}

export interface RewardPacket {
  sourceId: EntityId;
  amount: number;
}

export type SimulationNoticeCode =
  | "buildRejectedNoPath"
  | "buildRejectedOccupiedTile"
  | "buildRejectedInvalidTile"
  | "buildRejectedTileUnavailable"
  | "buildRejectedInsufficientMoney"
  | "waveAlreadyActive";

export interface SimulationNotice {
  code: SimulationNoticeCode;
  tick: number;
  commandId?: string;
  tileId?: TileId;
}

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

export interface BuildTowerCommand {
  type: "buildTower";
  tileId: TileId;
  towerType?: TowerTypeId;
  commandId?: string;
}

export interface StartWaveCommand {
  type: "startWave";
  commandId?: string;
}

export type GameCommand = BuildTowerCommand | StartWaveCommand;

export interface BoardTileSnapshot {
  id: TileId;
  coord: HexCoord;
  center: Vec2;
  buildable: boolean;
  blocked: boolean;
}

export interface BoardSnapshot {
  entranceTileId: TileId;
  goalTileId: TileId;
  currentPath: TileId[];
  pathVersion: number;
  tiles: BoardTileSnapshot[];
}

export interface EnemySnapshot {
  id: EntityId;
  position: Vec2;
  currentTileId: TileId;
  route: TileId[];
  routeIndex: number;
  hp: number;
  dead: boolean;
  reachedGoal: boolean;
}

export interface TowerSnapshot {
  id: EntityId;
  tileId: TileId;
  position: Vec2;
  cooldownRemaining: number;
}

export interface ProjectileSnapshot {
  id: EntityId;
  position: Vec2;
  previousPosition: Vec2;
  velocity: Vec2;
  destroyed: boolean;
}

export interface RunSnapshot {
  tick: number;
  time: number;
  status: RunStatus;
  health: number;
  money: number;
  board: BoardSnapshot;
  enemies: EnemySnapshot[];
  towers: TowerSnapshot[];
  projectiles: ProjectileSnapshot[];
  notices: SimulationNotice[];
}

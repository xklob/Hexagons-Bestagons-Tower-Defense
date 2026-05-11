/**
 * Converts mutable simulation state into copy-safe public snapshots.
 *
 * The simulation owns and mutates `GameState` in place. This file builds new
 * objects and arrays for external readers so callers can inspect the run
 * without accidentally mutating live simulation data.
 */

import {
  DEFAULT_GAME_CONTENT,
  REGULAR_TOWER_TYPES,
  getWaveEnemyCount,
  type WaveDefinition
} from "./content.js";
import { getActiveSupportShieldTotals } from "./enemyShields.js";
import { calculateTowerSellRefund, calculateWallConversionCost, getNextTowerUpgradeCost } from "./towerEconomy.js";
import { cloneTowerTargeting } from "./towerTargeting.js";
import { getEffectiveFireRate, getTowerLevelStats, getTowerMaxLevel } from "./towerStats.js";
import type {
  BoardTileSnapshot,
  BoardMapSource,
  CombatEffectSnapshot,
  EnemySnapshot,
  EnemyTypeId,
  GameState,
  ProjectileSnapshot,
  RunSnapshot,
  TowerCatalogEntrySnapshot,
  TowerConversionOptionSnapshot,
  TowerSnapshot,
  TowerUpgradePreviewSnapshot,
  WaveCompositionEntrySnapshot,
  WaveSnapshot
} from "./types.js";

/** Builds the complete public view for the current tick. */
export function buildSnapshot(state: GameState): RunSnapshot {
  return {
    tick: state.tick,
    time: state.time,
    status: state.status,
    health: state.player.health,
    money: state.player.money,
    wave: buildWaveSnapshot(state),
    campaign: state.campaign === null ? null : { ...state.campaign },
    board: {
      mapSource: copyMapSource(state.board.mapSource),
      mapSettings: state.board.mapSettings === null ? null : { ...state.board.mapSettings },
      tileRadius: state.board.tileRadius,
      entranceTileId: state.board.entranceTileId,
      goalTileId: state.board.goalTileId,
      currentPath: [...state.board.currentPath],
      pathVersion: state.board.pathVersion,
      tiles: Object.values(state.board.tiles).map(toBoardTileSnapshot)
    },
    enemies: state.enemies.map((enemy) => toEnemySnapshot(enemy, state)),
    towers: state.towers.map((tower) => toTowerSnapshot(tower, state)),
    towerCatalog: buildTowerCatalogSnapshot(state),
    projectiles: state.projectiles.map(toProjectileSnapshot),
    combatEffects: state.combatEffects.map(toCombatEffectSnapshot),
    notices: state.notices.map((notice) => ({ ...notice }))
  };
}

/** Copies the generated/authored source descriptor without exposing nested references. */
function copyMapSource(mapSource: BoardMapSource): BoardMapSource {
  if (mapSource.kind === "generated") {
    return {
      kind: mapSource.kind,
      label: mapSource.label,
      settings: { ...mapSource.settings }
    };
  }

  return {
    kind: mapSource.kind,
    id: mapSource.id,
    label: mapSource.label
  };
}

/** Copies wave sequencing and timer detail for frontend readouts and deterministic tests. */
function buildWaveSnapshot(state: GameState): WaveSnapshot {
  const wave =
    state.wave.currentWaveIndex === null ? undefined : getRunWaveDefinition(state, state.wave.currentWaveIndex);
  const nextWaveIndex = getNextWaveIndex(state);
  const nextWave = nextWaveIndex === null ? undefined : getRunWaveDefinition(state, nextWaveIndex);
  const currentWaveEnemyCount = wave === undefined ? null : getWaveEnemyCount(wave);
  const activeEnemyCount = state.enemies.filter((enemy) => !enemy.dead && !enemy.reachedGoal).length;
  const spawnedEnemyCount = currentWaveEnemyCount === null ? 0 : currentWaveEnemyCount - state.wave.remainingEnemies;
  const clearedEnemyCount = Math.max(0, spawnedEnemyCount - activeEnemyCount);
  const progressRatio =
    currentWaveEnemyCount === null || currentWaveEnemyCount === 0
      ? 0
      : clampRatio(clearedEnemyCount / currentWaveEnemyCount);

  return {
    status: state.wave.status,
    currentWaveId: wave?.id ?? null,
    currentWaveLabel: wave?.label ?? null,
    currentWaveIndex: state.wave.currentWaveIndex,
    currentWaveNumber: state.wave.currentWaveIndex === null ? null : state.wave.currentWaveIndex + 1,
    currentWaveComposition: buildWaveCompositionSnapshot(wave),
    nextWaveId: nextWave?.id ?? null,
    nextWaveLabel: nextWave?.label ?? null,
    nextWaveNumber: nextWaveIndex === null ? null : nextWaveIndex + 1,
    nextWaveComposition: buildWaveCompositionSnapshot(nextWave),
    totalWaves: state.wave.totalWaves,
    remainingEnemies: state.wave.remainingEnemies,
    nextSpawnIn: state.wave.status === "spawning" ? state.wave.nextSpawnTimer : 0,
    nextWaveIn: state.wave.status === "waiting" ? state.wave.nextWaveTimer : 0,
    currentWaveEnemyCount,
    spawnedEnemyCount,
    clearedEnemyCount,
    progressRatio
  };
}

/** Reads a wave from this run's content instead of the global default library. */
function getRunWaveDefinition(state: GameState, waveIndex: number): WaveDefinition | undefined {
  return state.waves[waveIndex];
}

/** Returns the next authored wave index that can still be scheduled, including wave one before start. */
function getNextWaveIndex(state: GameState): number | null {
  const nextWaveIndex = state.wave.currentWaveIndex === null ? 0 : state.wave.currentWaveIndex + 1;

  return nextWaveIndex < state.wave.totalWaves ? nextWaveIndex : null;
}

/** Aggregates one wave's spawn groups into stable enemy-type counts for compact UI display. */
function buildWaveCompositionSnapshot(wave: WaveDefinition | undefined): WaveCompositionEntrySnapshot[] {
  if (wave === undefined) {
    return [];
  }

  const countsByType = new Map<EnemyTypeId, number>();
  const orderedTypes: EnemyTypeId[] = [];

  for (const spawnGroup of wave.spawnGroups) {
    if (!countsByType.has(spawnGroup.enemyType)) {
      orderedTypes.push(spawnGroup.enemyType);
    }

    countsByType.set(spawnGroup.enemyType, (countsByType.get(spawnGroup.enemyType) ?? 0) + spawnGroup.enemyCount);
  }

  return orderedTypes.map((enemyType) => ({
    enemyType,
    enemyCount: countsByType.get(enemyType) ?? 0
  }));
}

/** Copies tower content stats plus current affordability for frontend build UI. */
function buildTowerCatalogSnapshot(state: GameState): TowerCatalogEntrySnapshot[] {
  return Object.values(DEFAULT_GAME_CONTENT.towers).map((tower) => ({
    towerType: tower.towerType,
    attackKind: tower.attack.kind,
    cost: tower.cost,
    range: tower.range,
    fireRate: tower.fireRate,
    damage: "damage" in tower.attack ? tower.attack.damage : null,
    projectileSpeed: "projectileSpeed" in tower.attack ? tower.attack.projectileSpeed : null,
    projectileRadius: "projectileRadius" in tower.attack ? tower.attack.projectileRadius : null,
    projectileMaxAge: "projectileMaxAge" in tower.attack ? tower.attack.projectileMaxAge : null,
    projectileTurnRate: tower.attack.kind === "missile" ? tower.attack.projectileTurnRate : null,
    beamWidth: tower.attack.kind === "laser" ? tower.attack.beamWidth : null,
    splashRadius: tower.attack.kind === "missile" ? tower.attack.splashRadius : null,
    fireRateMultiplier: tower.attack.kind === "boost" ? tower.attack.fireRateMultiplier : null,
    canAfford: state.player.money >= tower.cost
  }));
}

/** Keeps progress values stable for callers even if custom test states drift outside normal bounds. */
function clampRatio(value: number): number {
  return Math.max(0, Math.min(value, 1));
}

/** Copies one board tile and derives the public `blocked` flag from tower occupancy. */
function toBoardTileSnapshot(tile: GameState["board"]["tiles"][string]): BoardTileSnapshot {
  return {
    id: tile.id,
    coord: { ...tile.coord },
    center: { ...tile.center },
    buildable: tile.buildable,
    blocked: tile.blockedByTowerId !== null
  };
}

/** Copies the enemy fields that callers need for rendering, tests, and run status inspection. */
function toEnemySnapshot(enemy: GameState["enemies"][number], state: GameState): EnemySnapshot {
  const bonusShield = getActiveSupportShieldTotals(state.enemies, enemy);

  return {
    id: enemy.id,
    enemyType: enemy.enemyType,
    position: { ...enemy.position },
    currentTileId: enemy.currentTileId,
    route: [...enemy.route],
    routeIndex: enemy.routeIndex,
    hp: enemy.hp,
    maxHp: enemy.maxHp,
    radius: enemy.radius,
    baseShieldHp: enemy.baseShieldHp,
    baseShieldMax: enemy.baseShieldMax,
    bonusShieldHp: bonusShield.hp,
    bonusShieldMax: bonusShield.maxHp,
    supportShieldRadius: enemy.supportShield?.radius ?? null,
    dead: enemy.dead,
    reachedGoal: enemy.reachedGoal
  };
}

/** Copies the public tower fields without exposing mutable tower records. */
function toTowerSnapshot(tower: GameState["towers"][number], state: GameState): TowerSnapshot {
  const upgradeCost = getNextTowerUpgradeCost(tower.towerType, tower.level);

  return {
    id: tower.id,
    towerType: tower.towerType,
    tileId: tower.tileId,
    position: { ...tower.position },
    level: tower.level,
    maxLevel: getTowerMaxLevel(tower.towerType),
    totalInvested: tower.totalInvested,
    range: tower.range,
    fireRate: tower.fireRate,
    effectiveFireRate: getEffectiveFireRate(state.towers, tower),
    attackKind: tower.attack.kind,
    damage: "damage" in tower.attack ? tower.attack.damage : null,
    projectileSpeed: "projectileSpeed" in tower.attack ? tower.attack.projectileSpeed : null,
    projectileRadius: "projectileRadius" in tower.attack ? tower.attack.projectileRadius : null,
    projectileMaxAge: "projectileMaxAge" in tower.attack ? tower.attack.projectileMaxAge : null,
    projectileTurnRate: tower.attack.kind === "missile" ? tower.attack.projectileTurnRate : null,
    beamWidth: tower.attack.kind === "laser" ? tower.attack.beamWidth : null,
    splashRadius: tower.attack.kind === "missile" ? tower.attack.splashRadius : null,
    fireRateMultiplier: tower.attack.kind === "boost" ? tower.attack.fireRateMultiplier : null,
    cooldownRemaining: tower.cooldownRemaining,
    sellRefund: calculateTowerSellRefund(tower.totalInvested),
    upgradeCost,
    canAffordUpgrade: upgradeCost !== null && state.player.money >= upgradeCost,
    nextUpgradePreview: buildNextUpgradePreview(tower, state.towers),
    conversionOptions: buildConversionOptions(tower, state),
    targeting: cloneTowerTargeting(tower.targeting)
  };
}

/** Builds wall conversion options from backend economy rules and current money. */
function buildConversionOptions(
  tower: GameState["towers"][number],
  state: GameState
): TowerConversionOptionSnapshot[] {
  if (tower.towerType !== "wall") {
    return [];
  }

  return REGULAR_TOWER_TYPES.map((targetTowerType) => {
    const cost = calculateWallConversionCost(tower.totalInvested, targetTowerType);

    return {
      targetTowerType,
      cost,
      canAfford: state.player.money >= cost
    };
  });
}

/** Builds the next-level preview shown by occupied-tower inspection UI. */
function buildNextUpgradePreview(
  tower: GameState["towers"][number],
  towers: readonly GameState["towers"][number][]
): TowerUpgradePreviewSnapshot | null {
  const cost = getNextTowerUpgradeCost(tower.towerType, tower.level);

  if (cost === null) {
    return null;
  }

  const nextLevelStats = getTowerLevelStats(tower.towerType, tower.level + 1);
  const previewTower = {
    ...tower,
    level: nextLevelStats.level,
    range: nextLevelStats.range,
    fireRate: nextLevelStats.fireRate,
    attack: { ...nextLevelStats.attack }
  };
  const previewTowers = towers.map((candidate) => (candidate.id === tower.id ? previewTower : candidate));

  return {
    level: nextLevelStats.level,
    cost,
    range: nextLevelStats.range,
    fireRate: nextLevelStats.fireRate,
    effectiveFireRate: getEffectiveFireRate(previewTowers, previewTower),
    damage: "damage" in nextLevelStats.attack ? nextLevelStats.attack.damage : null,
    fireRateMultiplier: nextLevelStats.attack.kind === "boost" ? nextLevelStats.attack.fireRateMultiplier : null
  };
}

/** Copies projectile motion fields so callers can observe travel between ticks. */
function toProjectileSnapshot(projectile: GameState["projectiles"][number]): ProjectileSnapshot {
  return {
    id: projectile.id,
    projectileType: projectile.projectileType,
    targetEnemyId: projectile.targetEnemyId,
    position: { ...projectile.position },
    previousPosition: { ...projectile.previousPosition },
    velocity: { ...projectile.velocity },
    radius: projectile.radius,
    splashRadius: projectile.splashRadius ?? null,
    destroyed: projectile.destroyed
  };
}

/** Copies one short-lived combat effect and normalizes its animation progress. */
function toCombatEffectSnapshot(effect: GameState["combatEffects"][number]): CombatEffectSnapshot {
  const progressRatio = clampRatio(effect.maxAge === 0 ? 1 : effect.age / effect.maxAge);

  if (effect.effectType === "laser") {
    return {
      id: effect.id,
      effectType: effect.effectType,
      sourceTowerId: effect.sourceTowerId,
      start: { ...effect.start },
      end: { ...effect.end },
      width: effect.width,
      progressRatio
    };
  }

  if (effect.effectType === "explosion") {
    return {
      id: effect.id,
      effectType: effect.effectType,
      sourceTowerId: effect.sourceTowerId,
      position: { ...effect.position },
      radius: effect.radius,
      progressRatio
    };
  }

  if (effect.effectType === "projectileImpact") {
    return {
      id: effect.id,
      effectType: effect.effectType,
      sourceTowerId: effect.sourceTowerId,
      position: { ...effect.position },
      radius: effect.radius,
      progressRatio
    };
  }

  if (effect.effectType === "enemyDeath") {
    return {
      id: effect.id,
      effectType: effect.effectType,
      sourceId: effect.sourceId,
      enemyType: effect.enemyType,
      position: { ...effect.position },
      radius: effect.radius,
      progressRatio
    };
  }

  return {
    id: effect.id,
    effectType: effect.effectType,
    sourceId: effect.sourceId,
    shieldKind: effect.shieldKind,
    enemyType: effect.enemyType,
    position: { ...effect.position },
    radius: effect.radius,
    progressRatio
  };
}

import type {
  BoardTileSnapshot,
  EnemySnapshot,
  GameState,
  ProjectileSnapshot,
  RunSnapshot,
  TowerSnapshot
} from "./types.js";

export function buildSnapshot(state: GameState): RunSnapshot {
  return {
    tick: state.tick,
    time: state.time,
    status: state.status,
    health: state.player.health,
    money: state.player.money,
    board: {
      entranceTileId: state.board.entranceTileId,
      goalTileId: state.board.goalTileId,
      currentPath: [...state.board.currentPath],
      pathVersion: state.board.pathVersion,
      tiles: Object.values(state.board.tiles).map(toBoardTileSnapshot)
    },
    enemies: state.enemies.map(toEnemySnapshot),
    towers: state.towers.map(toTowerSnapshot),
    projectiles: state.projectiles.map(toProjectileSnapshot),
    notices: state.notices.map((notice) => ({ ...notice }))
  };
}

function toBoardTileSnapshot(tile: GameState["board"]["tiles"][string]): BoardTileSnapshot {
  return {
    id: tile.id,
    coord: { ...tile.coord },
    center: { ...tile.center },
    buildable: tile.buildable,
    blocked: tile.blockedByTowerId !== null
  };
}

function toEnemySnapshot(enemy: GameState["enemies"][number]): EnemySnapshot {
  return {
    id: enemy.id,
    position: { ...enemy.position },
    currentTileId: enemy.currentTileId,
    route: [...enemy.route],
    routeIndex: enemy.routeIndex,
    hp: enemy.hp,
    dead: enemy.dead,
    reachedGoal: enemy.reachedGoal
  };
}

function toTowerSnapshot(tower: GameState["towers"][number]): TowerSnapshot {
  return {
    id: tower.id,
    tileId: tower.tileId,
    position: { ...tower.position },
    cooldownRemaining: tower.cooldownRemaining
  };
}

function toProjectileSnapshot(projectile: GameState["projectiles"][number]): ProjectileSnapshot {
  return {
    id: projectile.id,
    position: { ...projectile.position },
    previousPosition: { ...projectile.previousPosition },
    velocity: { ...projectile.velocity },
    destroyed: projectile.destroyed
  };
}

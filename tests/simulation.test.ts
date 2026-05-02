import { describe, expect, it } from "vitest";
import { RunController, createDefaultGameState, findPath } from "../src/index.js";
import { Simulation } from "../src/simulation/Simulation.js";
import type { EnemyState, GameState, ProjectileState } from "../src/game/types.js";

describe("hex pathing and tower builds", () => {
  it("returns an actual route through the default axial hex board", () => {
    const state = createDefaultGameState();
    const path = findPath(state.board, state.board.entranceTileId, state.board.goalTileId);

    expect(path[0]).toBe("0,1");
    expect(path.at(-1)).toBe("4,1");
    expect(path.length).toBeGreaterThan(1);
  });

  it("creates a tower when the build preserves all required routes", () => {
    const run = new RunController();

    run.enqueueCommand({ type: "buildTower", tileId: "2,0", commandId: "build-ok" });
    run.tick();

    const snapshot = run.getSnapshot();
    expect(snapshot.towers).toHaveLength(1);
    expect(snapshot.towers[0]?.tileId).toBe("2,0");
    expect(snapshot.money).toBe(90);
    expect(snapshot.notices).toEqual([]);
  });

  it("reroutes an active enemy when a tower is built on its projected path", () => {
    const run = new RunController();

    run.enqueueCommand({ type: "startWave", commandId: "wave" });
    run.tick();

    expect(run.getSnapshot().enemies[0]?.route).toContain("2,1");

    run.enqueueCommand({ type: "buildTower", tileId: "2,1", commandId: "reroute" });
    run.tick();

    const afterBuild = run.getSnapshot();
    expect(afterBuild.notices).toEqual([]);
    expect(afterBuild.towers[0]?.tileId).toBe("2,1");
    expect(afterBuild.enemies[0]?.route).not.toContain("2,1");

    for (let i = 0; i < 180; i += 1) {
      run.tick();
    }

    const afterMovement = run.getSnapshot();
    expect(afterMovement.enemies[0]?.currentTileId).not.toBe("0,1");
    expect(afterMovement.enemies[0]?.route).not.toContain("2,1");
  });

  it("keeps active enemies moving forward after a mid-edge reroute", () => {
    const run = new RunController();

    run.enqueueCommand({ type: "startWave", commandId: "wave" });
    run.tick();

    for (let i = 0; i < 20; i += 1) {
      run.tick();
    }

    const beforeReroute = run.getSnapshot().enemies[0];
    expect(beforeReroute?.currentTileId).toBe("0,1");
    expect(beforeReroute?.routeIndex).toBe(1);

    run.enqueueCommand({ type: "buildTower", tileId: "2,1", commandId: "reroute" });
    run.tick();

    const afterReroute = run.getSnapshot().enemies[0];
    expect(afterReroute?.route).not.toContain("2,1");
    expect(afterReroute?.routeIndex).toBe(1);
    expect(afterReroute?.position.x).toBeGreaterThan(beforeReroute?.position.x ?? Number.POSITIVE_INFINITY);
  });

  it("rejects a build only when future spawns would have no route to the goal", () => {
    const run = new RunController();

    run.enqueueCommand({ type: "buildTower", tileId: "1,1", commandId: "block-center" });
    run.tick();
    run.enqueueCommand({ type: "buildTower", tileId: "1,0", commandId: "block-upper" });
    run.tick();
    run.enqueueCommand({ type: "buildTower", tileId: "1,2", commandId: "block-lower" });
    run.tick();

    const snapshot = run.getSnapshot();
    expect(snapshot.towers.map((tower) => tower.tileId)).toEqual(["1,1", "1,0"]);
    expect(snapshot.notices).toContainEqual({
      code: "buildRejectedNoPath",
      commandId: "block-lower",
      tileId: "1,2",
      tick: 2
    });
  });

  it("rejects a build on the tile an active enemy currently occupies", () => {
    const run = new RunController();

    run.enqueueCommand({ type: "startWave", commandId: "wave" });
    run.tick();

    let occupiedTile: string | undefined;

    for (let i = 0; i < 160; i += 1) {
      run.tick();
      occupiedTile = run.getSnapshot().enemies[0]?.currentTileId;

      if (occupiedTile === "1,1") {
        break;
      }
    }

    expect(occupiedTile).toBe("1,1");

    run.enqueueCommand({ type: "buildTower", tileId: "1,1", commandId: "occupied" });
    run.tick();

    expect(run.getSnapshot().notices).toContainEqual({
      code: "buildRejectedOccupiedTile",
      commandId: "occupied",
      tileId: "1,1",
      tick: run.getSnapshot().tick - 1
    });
  });

  it("uses tower projectiles, damage, cleanup, and rewards in a public run", () => {
    const run = new RunController();

    run.enqueueCommand({ type: "buildTower", tileId: "1,0", commandId: "tower" });
    run.tick();
    run.enqueueCommand({ type: "startWave", commandId: "wave" });

    for (let i = 0; i < 600; i += 1) {
      run.tick();
    }

    const snapshot = run.getSnapshot();
    expect(snapshot.status).toBe("won");
    expect(snapshot.health).toBe(10);
    expect(snapshot.money).toBe(105);
    expect(snapshot.enemies).toHaveLength(0);
    expect(snapshot.projectiles).toHaveLength(0);
  });

  it("keeps terminal run snapshots stable after later commands and ticks", () => {
    const run = new RunController();

    run.enqueueCommand({ type: "buildTower", tileId: "1,0", commandId: "tower" });
    run.tick();
    run.enqueueCommand({ type: "startWave", commandId: "wave" });

    for (let i = 0; i < 600; i += 1) {
      run.tick();
    }

    const wonSnapshot = JSON.stringify(run.getSnapshot());

    run.enqueueCommand({ type: "buildTower", tileId: "2,0", commandId: "late-build" });
    run.enqueueCommand({ type: "startWave", commandId: "late-wave" });
    run.tick();
    run.tick();

    expect(JSON.stringify(run.getSnapshot())).toBe(wonSnapshot);

    const lostState = createDefaultGameState();
    lostState.status = "lost";

    const lostRun = new RunController(lostState);
    const lostSnapshot = JSON.stringify(lostRun.getSnapshot());

    lostRun.enqueueCommand({ type: "buildTower", tileId: "2,0", commandId: "late-build" });
    lostRun.enqueueCommand({ type: "startWave", commandId: "late-wave" });
    lostRun.tick();
    lostRun.tick();

    expect(JSON.stringify(lostRun.getSnapshot())).toBe(lostSnapshot);
  });

  it("returns snapshots that cannot corrupt later snapshot reads when mutated by callers", () => {
    const run = new RunController();

    run.enqueueCommand({ type: "buildTower", tileId: "2,0", commandId: "build-ok" });
    run.tick();

    const snapshot = run.getSnapshot();
    const originalSnapshot = JSON.stringify(snapshot);

    snapshot.board.currentPath.reverse();
    snapshot.board.tiles[0]!.center.x = 999;
    snapshot.notices.push({ code: "waveAlreadyActive", commandId: "mutated", tick: 999 });
    snapshot.towers.push({
      id: "mutated-tower",
      tileId: "mutated-tile",
      position: { x: 999, y: 999 },
      cooldownRemaining: 999
    });

    expect(JSON.stringify(run.getSnapshot())).toBe(originalSnapshot);
  });
});

describe("free projectile collision", () => {
  it("hits the first enemy intersected by the movement segment, even when another enemy is farther along the shot", () => {
    const state = createCollisionState([
      makeEnemy("enemy-far", { x: 80, y: 0 }),
      makeEnemy("enemy-near", { x: 35, y: 0 })
    ]);

    state.projectiles.push(makeProjectile({ x: 0, y: 0 }, { x: 260, y: 0 }, 12));

    new Simulation().tick(state, [], 0.25);

    const near = state.enemies.find((enemy) => enemy.id === "enemy-near");
    const far = state.enemies.find((enemy) => enemy.id === "enemy-far");

    expect(near?.hp).toBe(6);
    expect(far?.hp).toBe(18);
    expect(state.projectiles).toHaveLength(0);
  });

  it("does not tunnel through enemies when the projectile crosses them in one large tick", () => {
    const state = createCollisionState([makeEnemy("enemy-midpoint", { x: 250, y: 0 })]);

    state.projectiles.push(makeProjectile({ x: 0, y: 0 }, { x: 500, y: 0 }, 20));

    new Simulation().tick(state, [], 1);

    expect(state.enemies).toHaveLength(0);
    expect(state.player.money).toBe(105);
  });

  it("checks collision on the final live projectile segment before expiry", () => {
    const state = createCollisionState([makeEnemy("enemy-final-segment", { x: 40, y: 0 })]);

    state.projectiles.push({
      ...makeProjectile({ x: 0, y: 0 }, { x: 500, y: 0 }, 20),
      age: 1.9,
      maxAge: 2
    });

    new Simulation().tick(state, [], 1);

    expect(state.enemies).toHaveLength(0);
    expect(state.projectiles).toHaveLength(0);
    expect(state.player.money).toBe(105);
  });
});

describe("deterministic run snapshots", () => {
  it("replays the same command sequence into the same snapshot sequence", () => {
    expect(runScenario()).toEqual(runScenario());
  });
});

function runScenario(): string[] {
  const run = new RunController();
  const snapshots: string[] = [];

  run.enqueueCommand({ type: "buildTower", tileId: "2,0", commandId: "build" });
  run.tick();
  snapshots.push(JSON.stringify(run.getSnapshot()));

  run.enqueueCommand({ type: "startWave", commandId: "wave" });

  for (let i = 0; i < 90; i += 1) {
    run.tick();
    snapshots.push(JSON.stringify(run.getSnapshot()));
  }

  return snapshots;
}

function createCollisionState(enemies: EnemyState[]): GameState {
  const state = createDefaultGameState();
  state.enemies = enemies;
  state.towers = [];
  state.projectiles = [];
  state.wave.status = "complete";
  return state;
}

function makeEnemy(id: string, position: { x: number; y: number }): EnemyState {
  return {
    id,
    enemyType: "drone",
    position,
    currentTileId: "0,1",
    route: ["0,1"],
    routeIndex: 0,
    hp: 18,
    maxHp: 18,
    speed: 0,
    radius: 10,
    reward: 5,
    leakDamage: 1,
    dead: false,
    reachedGoal: false
  };
}

function makeProjectile(
  position: { x: number; y: number },
  velocity: { x: number; y: number },
  damage: number
): ProjectileState {
  return {
    id: "projectile-test",
    sourceTowerId: "tower-test",
    position: { ...position },
    previousPosition: { ...position },
    velocity,
    radius: 4,
    damage,
    age: 0,
    maxAge: 2,
    destroyed: false
  };
}

/**
 * Focused tests for semantic combat-effect snapshots.
 *
 * These tests drive the backend damage system directly because the behavior
 * under test is the short window between damage application and entity cleanup:
 * the simulation must record visual events before dead enemies disappear from
 * normal snapshots.
 */

import { describe, expect, it } from "vitest";
import {
  buildSnapshot,
  createDefaultGameState,
  type EnemyState,
  type EnemyTypeId,
  type GameState,
  type ProjectileState,
  type Vec2
} from "../src/index.js";
import { DEFAULT_GAME_CONTENT } from "../src/backend/game/content.js";
import { applyDamage, cleanupEntities, resolveProjectileCollisions } from "../src/backend/simulation/combat.js";

describe("semantic combat effects", () => {
  it("records projectile-impact effects for non-missile projectile hits", () => {
    const state = createDefaultGameState();
    const enemy = makeEnemy(state, "impact-target", "drone", { position: { x: 50, y: 0 } });

    state.enemies.push(enemy);
    state.projectiles.push(makeProjectile("projectile-basic", "tower-basic", { x: 0, y: 0 }, { x: 100, y: 0 }));

    resolveProjectileCollisions(state);
    applyDamage(state);

    const snapshot = buildSnapshot(state);
    const impact = snapshot.combatEffects.find((effect) => effect.effectType === "projectileImpact");

    expect(impact).toMatchObject({
      effectType: "projectileImpact",
      sourceTowerId: "tower-basic",
      radius: 9.6
    });
    expect(impact?.position.x).toBeGreaterThan(0);
    expect(impact?.position.x).toBeLessThan(enemy.position.x);
    expect(snapshot.projectiles[0]).toMatchObject({ destroyed: true });
    expect(snapshot.enemies[0]?.hp).toBe(enemy.maxHp - 4);
  });

  it("keeps an enemy death effect after cleanup removes the defeated enemy", () => {
    const state = createDefaultGameState();
    const enemy = makeEnemy(state, "death-target", "drone", { hp: 3 });

    state.enemies.push(enemy);
    state.damagePackets.push({ sourceId: "tower-basic", targetId: enemy.id, amount: 3 });

    applyDamage(state);
    cleanupEntities(state);

    const snapshot = buildSnapshot(state);

    expect(snapshot.enemies).toHaveLength(0);
    expect(snapshot.combatEffects).toContainEqual(
      expect.objectContaining({
        effectType: "enemyDeath",
        sourceId: "tower-basic",
        enemyType: "drone",
        position: enemy.position
      })
    );
  });

  it("scales boss death effects larger and longer than regular enemy death effects", () => {
    const regularState = createDefaultGameState();
    const bossState = createDefaultGameState();
    const regularEnemy = makeEnemy(regularState, "regular-target", "drone", { hp: 2 });
    const bossEnemy = makeEnemy(bossState, "boss-target", "boss", { hp: 2, baseShieldHp: 0 });

    regularState.enemies.push(regularEnemy);
    bossState.enemies.push(bossEnemy);
    regularState.damagePackets.push({ sourceId: "tower-basic", targetId: regularEnemy.id, amount: 2 });
    bossState.damagePackets.push({ sourceId: "tower-missile", targetId: bossEnemy.id, amount: 2 });

    applyDamage(regularState);
    applyDamage(bossState);

    const regularEffect = regularState.combatEffects.find((effect) => effect.effectType === "enemyDeath");
    const bossEffect = bossState.combatEffects.find((effect) => effect.effectType === "enemyDeath");

    expect(regularEffect).toBeDefined();
    expect(bossEffect).toBeDefined();
    expect(bossEffect?.radius).toBeGreaterThan(regularEffect?.radius ?? 0);
    expect(bossEffect?.maxAge).toBeGreaterThan(regularEffect?.maxAge ?? 0);
  });

  it("records innate shield-break effects when base shields absorb an oversized hit", () => {
    const state = createDefaultGameState();
    const enemy = makeEnemy(state, "shielded-target", "shielded", {
      baseShieldHp: 5,
      baseShieldMax: 24
    });

    state.enemies.push(enemy);
    state.damagePackets.push({ sourceId: "tower-laser", targetId: enemy.id, amount: 50 });

    applyDamage(state);

    const snapshot = buildSnapshot(state);

    expect(snapshot.enemies[0]).toMatchObject({ baseShieldHp: 0, hp: enemy.maxHp });
    expect(snapshot.combatEffects).toContainEqual(
      expect.objectContaining({
        effectType: "shieldBreak",
        sourceId: "tower-laser",
        shieldKind: "base",
        enemyType: "shielded"
      })
    );

    state.damagePackets.push({ sourceId: "tower-laser", targetId: enemy.id, amount: 6 });
    applyDamage(state);

    expect(buildSnapshot(state).enemies[0]).toMatchObject({ baseShieldHp: 0, hp: enemy.maxHp - 6 });
  });

  it("records support shield-break effects when active support shields absorb an oversized hit", () => {
    const state = createDefaultGameState();
    const support = makeEnemy(state, "support-source", "support", { position: { x: 0, y: 0 } });
    const target = makeEnemy(state, "support-target", "drone", {
      position: { x: 12, y: 0 },
      supportShieldGrants: [{ sourceEnemyId: support.id, hp: 4, maxHp: 12 }]
    });

    state.enemies.push(support, target);
    state.damagePackets.push({ sourceId: "tower-basic", targetId: target.id, amount: 50 });

    applyDamage(state);

    const snapshot = buildSnapshot(state);

    expect(snapshot.enemies.find((enemy) => enemy.id === target.id)).toMatchObject({ bonusShieldHp: 0, hp: target.maxHp });
    expect(snapshot.combatEffects).toContainEqual(
      expect.objectContaining({
        effectType: "shieldBreak",
        sourceId: "tower-basic",
        shieldKind: "support",
        enemyType: "drone"
      })
    );
  });
});

/** Builds an active enemy with default content stats and caller-controlled overrides. */
function makeEnemy(
  state: GameState,
  id: string,
  enemyType: EnemyTypeId,
  overrides: Partial<EnemyState> = {}
): EnemyState {
  const definition = DEFAULT_GAME_CONTENT.enemies[enemyType];
  const position = overrides.position ?? { x: 0, y: 0 };

  const enemy: EnemyState = {
    id,
    enemyType,
    position: copyVec2(position),
    currentTileId: state.board.entranceTileId,
    route: [...state.board.currentPath],
    routeIndex: 0,
    hp: definition.maxHp,
    maxHp: definition.maxHp,
    speed: definition.speed,
    radius: definition.radius,
    reward: definition.reward,
    leakDamage: definition.leakDamage,
    baseShieldHp: definition.baseShield,
    baseShieldMax: definition.baseShield,
    supportShieldGrants: [],
    supportShield: definition.supportShield ? { ...definition.supportShield } : null,
    dead: false,
    reachedGoal: false
  };

  return {
    ...enemy,
    ...overrides,
    position: copyVec2(position),
    route: overrides.route ? [...overrides.route] : [...state.board.currentPath],
    supportShieldGrants: overrides.supportShieldGrants ? [...overrides.supportShieldGrants] : []
  };
}

/** Builds a moving projectile aimed along a caller-controlled segment. */
function makeProjectile(id: string, sourceTowerId: string, previousPosition: Vec2, position: Vec2): ProjectileState {
  return {
    id,
    sourceTowerId,
    projectileType: "bullet",
    targetEnemyId: null,
    previousPosition: copyVec2(previousPosition),
    position: copyVec2(position),
    velocity: { x: 100, y: 0 },
    turnRate: null,
    radius: 4,
    damage: 4,
    age: 0,
    maxAge: 4,
    destroyed: false
  };
}

/** Copies a vector so tests do not share mutable position objects by accident. */
function copyVec2(position: Vec2): Vec2 {
  return { x: position.x, y: position.y };
}

/**
 * Shared enemy shield helpers for simulation systems and snapshots.
 *
 * Support shields are source-linked aura stacks: a support enemy can grant one
 * bonus shield stack to each eligible nearby non-support enemy. Combat consumes
 * active stacks before innate shields and decides whether a shielded hit can
 * continue into health, while snapshots aggregate the active stack values so
 * renderers can draw shield bars without owning gameplay rules.
 */

import { distanceSquared } from "../math/vector.js";
import type { EnemyState, EntityId, SupportShieldGrantState } from "./types.js";

/** Returns whether the enemy still participates in support shield rules. */
export function isEnemyActiveForShields(enemy: EnemyState): boolean {
  return !enemy.dead && !enemy.reachedGoal;
}

/** Returns whether the enemy can grant support shield stacks to nearby allies. */
export function isSupportShieldSource(enemy: EnemyState): boolean {
  return isEnemyActiveForShields(enemy) && enemy.supportShield !== null;
}

/** Returns whether the enemy can receive support shield stacks. */
export function isSupportShieldTarget(enemy: EnemyState): boolean {
  return isEnemyActiveForShields(enemy) && enemy.enemyType !== "support";
}

/** Returns the ids of support enemies that are active at this point in the tick. */
export function getActiveSupportShieldSourceIds(enemies: readonly EnemyState[]): Set<EntityId> {
  return new Set(enemies.filter(isSupportShieldSource).map((enemy) => enemy.id));
}

/** Aggregates currently active support shield HP and capacity for one target. */
export function getActiveSupportShieldTotals(
  enemies: readonly EnemyState[],
  target: EnemyState,
  activeSourceIds?: ReadonlySet<EntityId>
): { hp: number; maxHp: number } {
  let hp = 0;
  let maxHp = 0;

  for (const grant of target.supportShieldGrants) {
    if (!isGrantActive(enemies, target, grant, activeSourceIds)) {
      continue;
    }

    hp += grant.hp;
    maxHp += grant.maxHp;
  }

  return { hp, maxHp };
}

/** Consumes active support shield stacks and returns damage that still remains. */
export function consumeActiveSupportShieldDamage(
  enemies: readonly EnemyState[],
  target: EnemyState,
  amount: number,
  activeSourceIds: ReadonlySet<EntityId>
): number {
  let remainingDamage = amount;

  for (const grant of target.supportShieldGrants) {
    if (remainingDamage <= 0) {
      break;
    }

    if (grant.hp <= 0 || !isGrantActive(enemies, target, grant, activeSourceIds)) {
      continue;
    }

    const absorbed = Math.min(grant.hp, remainingDamage);
    grant.hp -= absorbed;
    remainingDamage -= absorbed;
  }

  return remainingDamage;
}

/** Returns whether one grant is currently protecting its target. */
function isGrantActive(
  enemies: readonly EnemyState[],
  target: EnemyState,
  grant: SupportShieldGrantState,
  activeSourceIds?: ReadonlySet<EntityId>
): boolean {
  if (!isSupportShieldTarget(target)) {
    return false;
  }

  const source = enemies.find((enemy) => enemy.id === grant.sourceEnemyId);

  if (!source?.supportShield) {
    return false;
  }

  const sourceIsActive = activeSourceIds === undefined ? isSupportShieldSource(source) : activeSourceIds.has(source.id);

  if (!sourceIsActive) {
    return false;
  }

  return distanceSquared(source.position, target.position) <= source.supportShield.radius * source.supportShield.radius;
}

/**
 * Support-shield aura updates for EDHB's ordered simulation tick.
 *
 * The support shield system creates source-linked bonus shield stacks after
 * enemies have spawned and moved. It also prunes stacks whose support source
 * left play after damage and cleanup. Damage consumption itself lives in the
 * combat system so shield absorption stays in the same phase as health changes.
 */

import { distanceSquared } from "../math/vector.js";
import { isSupportShieldSource, isSupportShieldTarget } from "../game/enemyShields.js";
import type { EnemyState, GameState } from "../game/types.js";

/** Grants missing support shield stacks from each active support to nearby eligible targets. */
export function updateSupportShieldGrants(state: GameState): void {
  const supportEnemies = state.enemies.filter(isSupportShieldSource);

  for (const target of state.enemies) {
    if (!isSupportShieldTarget(target)) {
      continue;
    }

    for (const support of supportEnemies) {
      if (!support.supportShield || !isInsideSupportAura(target, support)) {
        continue;
      }

      const existingGrant = target.supportShieldGrants.find((grant) => grant.sourceEnemyId === support.id);

      if (existingGrant) {
        // Existing grants are intentionally not refilled; each support-target pair grants once.
        continue;
      }

      target.supportShieldGrants.push({
        sourceEnemyId: support.id,
        hp: support.supportShield.bonusShield,
        maxHp: support.supportShield.bonusShield
      });
    }
  }
}

/** Removes grants whose support source is no longer active after cleanup. */
export function pruneExpiredSupportShieldGrants(state: GameState): void {
  const activeSupportIds = new Set(state.enemies.filter(isSupportShieldSource).map((enemy) => enemy.id));

  for (const enemy of state.enemies) {
    if (!isSupportShieldTarget(enemy)) {
      enemy.supportShieldGrants = [];
      continue;
    }

    enemy.supportShieldGrants = enemy.supportShieldGrants.filter((grant) => activeSupportIds.has(grant.sourceEnemyId));
  }
}

/** Returns whether the target is inside the support enemy's current aura radius. */
function isInsideSupportAura(target: EnemyState, support: EnemyState): boolean {
  if (!support.supportShield) {
    return false;
  }

  return distanceSquared(support.position, target.position) <= support.supportShield.radius * support.supportShield.radius;
}

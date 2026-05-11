// @vitest-environment happy-dom

/**
 * Tests for the snapshot-driven procedural audio controller.
 *
 * The sound library is faked so tests can verify trigger decisions without
 * relying on browser audio hardware, codecs, or autoplay policy behavior.
 */

import { beforeEach, describe, expect, it } from "vitest";
import { RunController, type RunSnapshot } from "../src/index.js";
import { FrontendAudioController, type CombatSoundLibrary } from "../src/frontend/audioController.js";

describe("FrontendAudioController", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("registers procedural sounds and only plays newly observed events after unlock", () => {
    const library = createFakeSoundLibrary();
    const controller = new FrontendAudioController(library);
    const firstSnapshot = withAudioEvents(new RunController().getSnapshot(), "a");

    controller.render(firstSnapshot);
    expect(library.addedAliases.length).toBeGreaterThan(0);
    expect(library.addedUrls.every((url) => url.startsWith("data:audio/wav;base64,"))).toBe(true);
    expect(library.playedAliases).toEqual([]);

    controller.attachUnlockListeners(window);
    window.dispatchEvent(new PointerEvent("pointerdown"));
    expect(library.playedAliases.at(-1)).toContain("unlock");

    controller.render(firstSnapshot);
    expect(library.playedAliases.filter((alias) => !alias.endsWith("unlock"))).toEqual([]);

    controller.render(withAudioEvents(new RunController().getSnapshot(), "b"));
    expect(library.playedAliases).toEqual(
      expect.arrayContaining([
        expect.stringContaining("basicFire"),
        expect.stringContaining("missileLaunch"),
        expect.stringContaining("laserFire"),
        expect.stringContaining("basicHit"),
        expect.stringContaining("missileExplosion")
      ])
    );
  });

  it("marks events as seen while muted so unmuting does not replay old combat", () => {
    const library = createFakeSoundLibrary();
    const controller = new FrontendAudioController(library);

    controller.attachUnlockListeners(window);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: " " }));
    library.playedAliases.length = 0;

    expect(controller.toggleMuted()).toBe(true);
    controller.render(withAudioEvents(new RunController().getSnapshot(), "muted"));
    expect(library.muteCount).toBe(1);
    expect(library.playedAliases).toEqual([]);

    expect(controller.toggleMuted()).toBe(false);
    controller.render(withAudioEvents(new RunController().getSnapshot(), "muted"));
    expect(library.unmuteCount).toBe(1);
    expect(library.playedAliases).toEqual([]);

    controller.render(withAudioEvents(new RunController().getSnapshot(), "unmuted"));
    expect(library.playedAliases.length).toBeGreaterThan(0);
  });

  it("does not treat non-bullet tower impact effects as Basic hits", () => {
    const library = createFakeSoundLibrary();
    const controller = new FrontendAudioController(library);
    const snapshot = withAudioEvents(new RunController().getSnapshot(), "laser");
    const laserImpactSnapshot = {
      ...snapshot,
      towers: snapshot.towers.map((tower) => ({ ...tower, attackKind: "laser" as const })),
      projectiles: [],
      combatEffects: snapshot.combatEffects.filter((effect) => effect.effectType === "projectileImpact")
    };

    controller.attachUnlockListeners(window);
    window.dispatchEvent(new PointerEvent("pointerdown"));
    library.playedAliases.length = 0;

    controller.render(laserImpactSnapshot);
    expect(library.playedAliases).toEqual([]);
  });

  it("deduplicates within a run and resets seen ids when a fresh run starts", () => {
    const library = createFakeSoundLibrary();
    const controller = new FrontendAudioController(library);
    const snapshot = withAudioEvents(new RunController().getSnapshot(), "repeat", 12);

    controller.attachUnlockListeners(window);
    window.dispatchEvent(new PointerEvent("pointerdown"));
    library.playedAliases.length = 0;

    controller.render(snapshot);
    const firstPlayCount = library.playedAliases.length;

    controller.render(snapshot);
    expect(library.playedAliases).toHaveLength(firstPlayCount);

    controller.render({ ...snapshot, tick: 0, projectiles: [], combatEffects: [] });
    controller.render(snapshot);
    expect(library.playedAliases.length).toBeGreaterThan(firstPlayCount);

    controller.destroy();
    expect(library.removedAliases.length).toBe(library.addedAliases.length);
  });

  it("does not play the unlock sound while muted and disables playback after library failures", () => {
    const library = createFakeSoundLibrary();
    const controller = new FrontendAudioController(library);

    controller.setMuted(true);
    controller.attachUnlockListeners(window);
    window.dispatchEvent(new PointerEvent("pointerdown"));
    expect(library.playedAliases).toEqual([]);

    controller.setMuted(false);
    library.throwOnPlay = true;
    controller.render(withAudioEvents(new RunController().getSnapshot(), "throws"));
    expect(library.playAttempts).toBe(1);

    controller.render(withAudioEvents(new RunController().getSnapshot(), "after-throw"));
    expect(library.playAttempts).toBe(1);
  });
});

interface FakeSoundLibrary extends CombatSoundLibrary {
  addedAliases: string[];
  addedUrls: string[];
  muteCount: number;
  playAttempts: number;
  playedAliases: string[];
  removedAliases: string[];
  throwOnPlay: boolean;
  unmuteCount: number;
}

/** Creates an in-memory sound-library fake with the methods the controller uses. */
function createFakeSoundLibrary(): FakeSoundLibrary {
  const aliases = new Set<string>();

  return {
    addedAliases: [],
    addedUrls: [],
    muteCount: 0,
    playAttempts: 0,
    playedAliases: [],
    removedAliases: [],
    throwOnPlay: false,
    unmuteCount: 0,
    add(alias, options): void {
      aliases.add(alias);
      this.addedAliases.push(alias);
      this.addedUrls.push(options.url);
    },
    exists(alias): boolean {
      return aliases.has(alias);
    },
    muteAll(): void {
      this.muteCount += 1;
    },
    play(alias): void {
      this.playAttempts += 1;

      if (this.throwOnPlay) {
        throw new Error("play failed");
      }

      this.playedAliases.push(alias);
    },
    remove(alias): void {
      this.removedAliases.push(alias);
      aliases.delete(alias);
    },
    unmuteAll(): void {
      this.unmuteCount += 1;
    }
  };
}

/** Adds representative projectile and combat-effect snapshots with stable ids. */
function withAudioEvents(snapshot: RunSnapshot, suffix: string, tick = 1): RunSnapshot {
  const tower = snapshot.towers[0] ?? {
    id: "tower-basic",
    towerType: "basic",
    tileId: "-1,0",
    position: { x: 0, y: 0 },
    level: 1,
    maxLevel: 5,
    totalInvested: 10,
    range: 125,
    fireRate: 1,
    effectiveFireRate: 1,
    attackKind: "bullet",
    damage: 12,
    projectileSpeed: 100,
    projectileRadius: 4,
    projectileMaxAge: 4,
    projectileTurnRate: null,
    beamWidth: null,
    splashRadius: null,
    fireRateMultiplier: null,
    cooldownRemaining: 0,
    sellRefund: 5,
    upgradeCost: 20,
    canAffordUpgrade: true,
    nextUpgradePreview: null,
    conversionOptions: [],
    targeting: { mode: "farthestAlongPath" }
  };

  return {
    ...snapshot,
    tick,
    towers: [tower],
    projectiles: [
      {
        id: `projectile-basic-${suffix}`,
        projectileType: "bullet",
        targetEnemyId: null,
        previousPosition: { x: 0, y: 0 },
        position: { x: 2, y: 0 },
        velocity: { x: 100, y: 0 },
        radius: 4,
        splashRadius: null,
        destroyed: false
      },
      {
        id: `projectile-missile-${suffix}`,
        projectileType: "missile",
        targetEnemyId: "enemy",
        previousPosition: { x: 0, y: 0 },
        position: { x: 1, y: 1 },
        velocity: { x: 40, y: 0 },
        radius: 6,
        splashRadius: 44,
        destroyed: false
      }
    ],
    combatEffects: [
      {
        id: `effect-laser-${suffix}`,
        effectType: "laser",
        sourceTowerId: tower.id,
        start: { x: 0, y: 0 },
        end: { x: 10, y: 0 },
        width: 12,
        progressRatio: 0
      },
      {
        id: `effect-impact-${suffix}`,
        effectType: "projectileImpact",
        sourceTowerId: tower.id,
        position: { x: 8, y: 0 },
        radius: 10,
        progressRatio: 0
      },
      {
        id: `effect-explosion-${suffix}`,
        effectType: "explosion",
        sourceTowerId: tower.id,
        position: { x: 12, y: 0 },
        radius: 44,
        progressRatio: 0
      }
    ]
  };
}

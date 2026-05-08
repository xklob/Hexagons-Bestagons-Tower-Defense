/**
 * Pixi particle renderer for transient combat effects.
 *
 * The backend exposes semantic combat-effect snapshots such as missile
 * explosions, enemy deaths, and shield breaks. This renderer turns those
 * snapshot records into lightweight Pixi particles without owning gameplay
 * state. Each effect id seeds a deterministic burst so repeated renders,
 * resizes, and tests stay stable.
 */

import { Container, Particle, ParticleContainer, Texture } from "pixi.js";
import type { RunSnapshot, Vec2 } from "../index.js";
import { COLORS } from "./constants.js";
import { toScreen, type BoardLayout } from "./lib.js";

type CombatEffectSnapshot = RunSnapshot["combatEffects"][number];
type ParticleEffectSnapshot = Extract<CombatEffectSnapshot, { effectType: "explosion" | "enemyDeath" | "shieldBreak" }>;

interface ParticleSeed {
  coreParticle: Particle;
  glowParticle: Particle;
  angle: number;
  distanceRatio: number;
  length: number;
  thickness: number;
  launchDelay: number;
  drift: number;
  spin: number;
  coreColor: number;
  glowColor: number;
}

interface ParticleBurst {
  effectId: string;
  particles: ParticleSeed[];
}

/** Draws snapshot-backed particle bursts on a dedicated Pixi particle layer. */
export class ParticleEffectRenderer {
  private readonly container = new ParticleContainer<Particle>({
    texture: Texture.WHITE,
    dynamicProperties: {
      position: true,
      rotation: true,
      vertex: true,
      color: true
    }
  });
  private readonly burstsByEffectId = new Map<string, ParticleBurst>();

  /** Creates the particle layer as a child of the board stage. */
  constructor(stage: Container) {
    this.container.blendMode = "add";
    stage.addChild(this.container);
  }

  /** Synchronizes particle bursts with the latest snapshot combat effects. */
  render(snapshot: RunSnapshot, layout: BoardLayout): void {
    const activeEffects = snapshot.combatEffects.filter(isParticleEffect);
    const activeEffectIds = new Set(activeEffects.map((effect) => effect.id));

    this.removeExpiredBursts(activeEffectIds);

    for (const effect of activeEffects) {
      const burst = this.ensureBurst(effect);
      const center = toScreen(effect.position, layout);

      this.updateBurstParticles(effect, burst, center, layout);
    }
  }

  /** Releases the Pixi particle container and clears local effect bookkeeping. */
  destroy(): void {
    this.burstsByEffectId.clear();
    this.container.destroy();
  }

  /** Removes particles whose source effect is no longer present in the snapshot. */
  private removeExpiredBursts(activeEffectIds: Set<string>): void {
    for (const [effectId, burst] of this.burstsByEffectId) {
      if (activeEffectIds.has(effectId)) {
        continue;
      }

      if (burst.particles.length > 0) {
        this.container.removeParticle(...burst.particles.flatMap((seed) => [seed.glowParticle, seed.coreParticle]));
        this.container.update();
      }

      this.burstsByEffectId.delete(effectId);
    }
  }

  /** Creates a deterministic burst the first time a snapshot effect appears. */
  private ensureBurst(effect: ParticleEffectSnapshot): ParticleBurst {
    const existing = this.burstsByEffectId.get(effect.id);

    if (existing) {
      return existing;
    }

    const random = createSeededRandom(effect.id);
    const particles = Array.from({ length: getParticleCount(effect) }, () => createParticleSeed(effect, random));
    const burst = { effectId: effect.id, particles };

    this.burstsByEffectId.set(effect.id, burst);
    this.container.addParticle(...particles.flatMap((seed) => [seed.glowParticle, seed.coreParticle]));
    this.container.update();

    return burst;
  }

  /** Projects one burst from world-space effect data into screen-space particle positions. */
  private updateBurstParticles(
    effect: ParticleEffectSnapshot,
    burst: ParticleBurst,
    center: Vec2,
    layout: BoardLayout
  ): void {
    const progress = clampRatio(effect.progressRatio);
    const fade = Math.max(0, 1 - progress);
    const screenRadius = effect.radius * layout.scale;

    for (const seed of burst.particles) {
      const launchProgress = clampRatio((progress - seed.launchDelay) / (1 - seed.launchDelay));
      const travelProgress = easeOutCubic(launchProgress);
      const distance = screenRadius * seed.distanceRatio * travelProgress;
      const sideDrift = seed.drift * screenRadius * launchProgress * fade;
      const x = center.x + Math.cos(seed.angle) * distance + Math.cos(seed.angle + Math.PI / 2) * sideDrift;
      const y = center.y + Math.sin(seed.angle) * distance + Math.sin(seed.angle + Math.PI / 2) * sideDrift;
      const stretch = 0.62 + fade * 0.9;
      const thickness = seed.thickness * (0.65 + fade * 0.35);
      const coreAlpha = Math.min(1, fade * launchProgress * getEffectAlpha(effect) * 1.28);
      const glowAlpha = Math.min(0.72, coreAlpha * 0.54);

      updateParticleStreak(seed.glowParticle, x, y, seed.angle, seed.spin, progress, seed.length * stretch * 1.34, thickness * 3.3, seed.glowColor, glowAlpha);
      updateParticleStreak(seed.coreParticle, x, y, seed.angle, seed.spin, progress, seed.length * stretch, thickness, seed.coreColor, coreAlpha);
    }
  }
}

/** Returns whether a combat-effect snapshot should produce particles. */
function isParticleEffect(effect: CombatEffectSnapshot): effect is ParticleEffectSnapshot {
  return effect.effectType === "explosion" || effect.effectType === "enemyDeath" || effect.effectType === "shieldBreak";
}

/** Creates one particle seed from an effect preset and deterministic random stream. */
function createParticleSeed(effect: ParticleEffectSnapshot, random: () => number): ParticleSeed {
  const colorChoices = getEffectColors(effect);
  const glowChoices = getEffectGlowColors(effect);
  const lengthRange = getParticleLengthRange(effect);
  const thicknessRange = getParticleThicknessRange(effect);
  const angle = random() * Math.PI * 2;
  const distanceRatio = getEffectDistanceFloor(effect) + random() * getEffectDistanceRange(effect);
  const length = lengthRange.min + random() * (lengthRange.max - lengthRange.min);
  const thickness = thicknessRange.min + random() * (thicknessRange.max - thicknessRange.min);
  const launchDelay = random() * 0.16;
  const drift = (random() - 0.5) * 0.22;
  const spin = (random() - 0.5) * Math.PI * 2;
  const coreColor = colorChoices[Math.floor(random() * colorChoices.length)] ?? HOT_WHITE;
  const glowColor = glowChoices[Math.floor(random() * glowChoices.length)] ?? coreColor;
  const glowParticle = createStreakParticle(glowColor, length * 1.34, thickness * 3.3, angle, 0.5);
  const coreParticle = createStreakParticle(coreColor, length, thickness, angle, 1);

  return { coreParticle, glowParticle, angle, distanceRatio, length, thickness, launchDelay, drift, spin, coreColor, glowColor };
}

/** Creates one rectangular streak from the shared white texture. */
function createStreakParticle(tint: number, length: number, thickness: number, rotation: number, alpha: number): Particle {
  return new Particle({
    texture: Texture.WHITE,
    anchorX: 0.5,
    anchorY: 0.5,
    tint,
    alpha,
    scaleX: length,
    scaleY: thickness,
    rotation
  });
}

/** Updates a spark streak and keeps the broad glow aligned with its hot core. */
function updateParticleStreak(
  particle: Particle,
  x: number,
  y: number,
  angle: number,
  spin: number,
  progress: number,
  length: number,
  thickness: number,
  tint: number,
  alpha: number
): void {
  particle.x = x;
  particle.y = y;
  particle.rotation = angle + spin * progress * 0.16;
  particle.scaleX = length;
  particle.scaleY = thickness;
  particle.tint = tint;
  particle.alpha = alpha;
}

/** Chooses a particle count that keeps boss bursts larger than ordinary deaths. */
function getParticleCount(effect: ParticleEffectSnapshot): number {
  if (effect.effectType === "explosion") {
    return 42;
  }

  if (effect.effectType === "shieldBreak") {
    return effect.shieldKind === "support" ? 24 : 28;
  }

  if (effect.enemyType === "boss") {
    return 72;
  }

  if (effect.enemyType === "fast") {
    return 22;
  }

  return 30;
}

const HOT_WHITE = 0xffffff;
const HOT_YELLOW = 0xfff7a8;
const NEON_AMBER = 0xffd21f;
const NEON_ORANGE = 0xff7a00;
const NEON_RED_ORANGE = 0xff3300;
const NEON_CYAN = 0x66f7ff;
const NEON_BLUE = 0x00b8ff;
const NEON_LIME = 0xc8ff2a;
const NEON_MINT = 0x66ffd8;
const NEON_MAGENTA = 0xff4dff;

/** Returns white-hot spark cores with semantic color accents. */
function getEffectColors(effect: ParticleEffectSnapshot): number[] {
  if (effect.effectType === "explosion") {
    return [HOT_WHITE, HOT_YELLOW, NEON_AMBER, NEON_ORANGE, NEON_RED_ORANGE];
  }

  if (effect.effectType === "shieldBreak") {
    return effect.shieldKind === "support"
      ? [HOT_WHITE, HOT_YELLOW, NEON_LIME, NEON_MINT]
      : [HOT_WHITE, NEON_CYAN, NEON_BLUE, COLORS.shieldBase];
  }

  if (effect.enemyType === "fast") {
    return [HOT_WHITE, HOT_YELLOW, NEON_ORANGE, COLORS.enemyFast];
  }

  if (effect.enemyType === "shielded") {
    return [HOT_WHITE, NEON_CYAN, HOT_YELLOW, COLORS.enemyShielded];
  }

  if (effect.enemyType === "support") {
    return [HOT_WHITE, HOT_YELLOW, NEON_LIME, NEON_MINT];
  }

  if (effect.enemyType === "boss") {
    return [HOT_WHITE, HOT_YELLOW, NEON_MAGENTA, NEON_ORANGE, COLORS.enemyBoss];
  }

  return [HOT_WHITE, HOT_YELLOW, NEON_AMBER, NEON_ORANGE];
}

/** Returns wider low-opacity glow colors that make sparks read neon on dark boards. */
function getEffectGlowColors(effect: ParticleEffectSnapshot): number[] {
  if (effect.effectType === "shieldBreak") {
    return effect.shieldKind === "support"
      ? [NEON_LIME, HOT_YELLOW, COLORS.shieldBonus]
      : [NEON_CYAN, NEON_BLUE, COLORS.shieldBase];
  }

  if (effect.effectType === "enemyDeath" && effect.enemyType === "boss") {
    return [NEON_MAGENTA, NEON_ORANGE, HOT_YELLOW];
  }

  if (effect.effectType === "enemyDeath" && effect.enemyType === "shielded") {
    return [NEON_CYAN, NEON_BLUE, HOT_YELLOW];
  }

  return [NEON_ORANGE, NEON_AMBER, HOT_YELLOW];
}

/** Returns pixel-length ranges for spark streaks rendered from the one-pixel texture. */
function getParticleLengthRange(effect: ParticleEffectSnapshot): { min: number; max: number } {
  if (effect.effectType === "explosion") {
    return { min: 10, max: 24 };
  }

  if (effect.effectType === "shieldBreak") {
    return { min: 8, max: 17 };
  }

  return effect.enemyType === "boss" ? { min: 12, max: 28 } : { min: 8, max: 18 };
}

/** Returns pixel-thickness ranges for spark streaks rendered from the one-pixel texture. */
function getParticleThicknessRange(effect: ParticleEffectSnapshot): { min: number; max: number } {
  if (effect.effectType === "explosion") {
    return { min: 1.4, max: 2.8 };
  }

  if (effect.effectType === "shieldBreak") {
    return { min: 1.2, max: 2.3 };
  }

  return effect.enemyType === "boss" ? { min: 1.4, max: 3 } : { min: 1.1, max: 2.4 };
}

/** Returns how far particles should spread relative to their source effect radius. */
function getEffectDistanceRange(effect: ParticleEffectSnapshot): number {
  if (effect.effectType === "explosion") {
    return 1.1;
  }

  if (effect.effectType === "shieldBreak") {
    return 0.8;
  }

  return effect.enemyType === "boss" ? 1.35 : 1;
}

/** Keeps sparks close enough to share a visible central origin before spreading. */
function getEffectDistanceFloor(effect: ParticleEffectSnapshot): number {
  if (effect.effectType === "shieldBreak") {
    return 0.2;
  }

  return effect.effectType === "explosion" ? 0.24 : 0.18;
}

/** Returns the peak opacity for one effect class so feedback stays readable. */
function getEffectAlpha(effect: ParticleEffectSnapshot): number {
  if (effect.effectType === "shieldBreak") {
    return 0.92;
  }

  return effect.effectType === "explosion" ? 1 : 0.96;
}

/** Builds a tiny deterministic random generator from an effect id. */
function createSeededRandom(seedText: string): () => number {
  let seed = 0x811c9dc5;

  for (let index = 0; index < seedText.length; index += 1) {
    seed ^= seedText.charCodeAt(index);
    seed = Math.imul(seed, 0x01000193);
  }

  return () => {
    seed += 0x6d2b79f5;
    let value = seed;

    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);

    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooths the burst travel so particles start quickly and settle as they fade. */
function easeOutCubic(value: number): number {
  const clamped = clampRatio(value);

  return 1 - (1 - clamped) ** 3;
}

/** Keeps animation ratios inside the range expected by Pixi display properties. */
function clampRatio(value: number): number {
  return Math.max(0, Math.min(value, 1));
}

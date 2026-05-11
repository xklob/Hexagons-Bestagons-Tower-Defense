/**
 * Procedural combat-audio controller for the browser frontend.
 *
 * The simulation exposes combat events through snapshots. This module consumes
 * those immutable snapshots, generates short local sound assets in code, and
 * asks `@pixi/sound` to play one-shot feedback without feeding anything back
 * into gameplay state.
 */

import { sound as pixiSound } from "@pixi/sound";
import type { RunSnapshot } from "../index.js";

const SAMPLE_RATE = 22_050;
const AUDIO_ALIAS_PREFIX = "edhb.audio.";
const MAX_PLAYS_PER_RENDER = 8;

/** Small subset of `@pixi/sound` used by the controller and faked by tests. */
export interface CombatSoundLibrary {
  add(alias: string, options: { url: string; preload: boolean; volume: number; singleInstance?: boolean }): unknown;
  exists(alias: string, assert?: boolean): boolean;
  muteAll(): unknown;
  play(alias: string, options?: { volume?: number; singleInstance?: boolean }): unknown;
  remove(alias: string): unknown;
  unmuteAll(): unknown;
}

type CombatSoundKey = "unlock" | "basicFire" | "basicHit" | "laserFire" | "missileLaunch" | "missileExplosion";
type WaveShape = "sine" | "square" | "triangle";

interface ToneDefinition {
  wave: WaveShape;
  startHz: number;
  endHz: number;
  gain: number;
}

interface SoundDefinition {
  key: CombatSoundKey;
  alias: string;
  duration: number;
  volume: number;
  tones: readonly ToneDefinition[];
  noiseGain: number;
  seed: number;
  attack: number;
  release: number;
}

const SOUND_DEFINITIONS: readonly SoundDefinition[] = [
  defineSound("unlock", 0.02, 0, [{ wave: "sine", startHz: 220, endHz: 220, gain: 0 }], 0, 1, 0.002, 0.01),
  defineSound("basicFire", 0.07, 0.32, [{ wave: "triangle", startHz: 920, endHz: 560, gain: 0.88 }], 0.05, 2, 0.004, 0.035),
  defineSound("basicHit", 0.08, 0.3, [{ wave: "square", startHz: 210, endHz: 120, gain: 0.68 }], 0.26, 3, 0.002, 0.055),
  defineSound("laserFire", 0.11, 0.28, [{ wave: "sine", startHz: 1_260, endHz: 1_920, gain: 0.82 }], 0.03, 4, 0.002, 0.04),
  defineSound("missileLaunch", 0.16, 0.36, [{ wave: "triangle", startHz: 95, endHz: 240, gain: 0.7 }], 0.22, 5, 0.015, 0.06),
  defineSound(
    "missileExplosion",
    0.24,
    0.48,
    [
      { wave: "sine", startHz: 120, endHz: 45, gain: 0.82 },
      { wave: "square", startHz: 65, endHz: 38, gain: 0.28 }
    ],
    0.36,
    6,
    0.003,
    0.16
  )
];

const SOUND_DEFINITIONS_BY_KEY = new Map(SOUND_DEFINITIONS.map((definition) => [definition.key, definition]));

/** Snapshot-driven audio layer for projectile launches and combat effects. */
export class FrontendAudioController {
  private muted = false;
  private unlocked = false;
  private registered = false;
  private available = true;
  private lastSnapshotTick: number | null = null;
  private readonly seenProjectileIds = new Set<string>();
  private readonly seenCombatEffectIds = new Set<string>();
  private unlockTarget: Window | null = null;
  private readonly handleUnlockBound = () => this.unlock();

  /** Creates the controller around the shared Pixi sound library. */
  constructor(private readonly soundLibrary: CombatSoundLibrary = pixiSound) {}

  /** Registers pointer and keyboard listeners that unlock browser audio playback. */
  attachUnlockListeners(target: Window = window): void {
    if (this.unlockTarget) {
      return;
    }

    this.unlockTarget = target;
    target.addEventListener("pointerdown", this.handleUnlockBound, { capture: true, passive: true });
    target.addEventListener("keydown", this.handleUnlockBound, { capture: true });
  }

  /** Returns whether the user has muted future sound playback. */
  isMuted(): boolean {
    return this.muted;
  }

  /** Sets the muted state and forwards it to any currently playing Pixi sounds. */
  setMuted(muted: boolean): void {
    this.muted = muted;

    if (!this.available) {
      return;
    }

    try {
      if (muted) {
        this.soundLibrary.muteAll();
      } else {
        this.soundLibrary.unmuteAll();
      }
    } catch {
      this.available = false;
    }
  }

  /** Toggles the muted state and returns the new value. */
  toggleMuted(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  /** Consumes a snapshot and plays sounds only for newly observed combat events. */
  render(snapshot: RunSnapshot): void {
    this.resetSeenEventsForFreshRun(snapshot);
    this.registerSounds();

    const soundKeys = this.collectNewSoundKeys(snapshot);

    if (this.muted || !this.unlocked || !this.available) {
      this.lastSnapshotTick = snapshot.tick;
      return;
    }

    for (const soundKey of soundKeys.slice(0, MAX_PLAYS_PER_RENDER)) {
      this.playSound(soundKey);
    }

    this.lastSnapshotTick = snapshot.tick;
  }

  /** Removes unlock listeners and procedural sound aliases owned by this controller. */
  destroy(): void {
    this.removeUnlockListeners();

    if (!this.registered) {
      return;
    }

    for (const definition of SOUND_DEFINITIONS) {
      try {
        this.soundLibrary.remove(definition.alias);
      } catch {
        this.available = false;
      }
    }
  }

  /** Marks browser audio as unlocked and primes Pixi sound with a silent clip. */
  private unlock(): void {
    if (this.unlocked) {
      return;
    }

    this.unlocked = true;
    this.registerSounds();
    this.removeUnlockListeners();

    if (!this.muted) {
      this.playSound("unlock", true);
    }
  }

  /** Removes gesture listeners once audio has unlocked or the app is destroyed. */
  private removeUnlockListeners(): void {
    if (!this.unlockTarget) {
      return;
    }

    this.unlockTarget.removeEventListener("pointerdown", this.handleUnlockBound, { capture: true });
    this.unlockTarget.removeEventListener("keydown", this.handleUnlockBound, { capture: true });
    this.unlockTarget = null;
  }

  /** Registers generated WAV data URIs with Pixi once per app lifetime. */
  private registerSounds(): void {
    if (this.registered || !this.available) {
      return;
    }

    try {
      for (const definition of SOUND_DEFINITIONS) {
        if (!this.soundLibrary.exists(definition.alias, false)) {
          this.soundLibrary.add(definition.alias, {
            url: createProceduralSoundDataUri(definition),
            preload: true,
            volume: definition.volume,
            singleInstance: definition.key === "laserFire"
          });
        }
      }

      this.registered = true;
    } catch {
      this.available = false;
    }
  }

  /** Collects sound keys while marking ids as seen even if audio is muted or locked. */
  private collectNewSoundKeys(snapshot: RunSnapshot): CombatSoundKey[] {
    const soundKeys: CombatSoundKey[] = [];

    for (const projectile of snapshot.projectiles) {
      if (this.seenProjectileIds.has(projectile.id)) {
        continue;
      }

      this.seenProjectileIds.add(projectile.id);
      soundKeys.push(projectile.projectileType === "missile" ? "missileLaunch" : "basicFire");
    }

    for (const effect of snapshot.combatEffects) {
      if (this.seenCombatEffectIds.has(effect.id)) {
        continue;
      }

      this.seenCombatEffectIds.add(effect.id);

      if (effect.effectType === "laser") {
        soundKeys.push("laserFire");
      } else if (effect.effectType === "projectileImpact" && this.shouldPlayBasicImpact(snapshot, effect.sourceTowerId)) {
        soundKeys.push("basicHit");
      } else if (effect.effectType === "explosion") {
        soundKeys.push("missileExplosion");
      }
    }

    return soundKeys;
  }

  /** Treats projectile impacts as Basic hits unless a known non-bullet tower owns them. */
  private shouldPlayBasicImpact(snapshot: RunSnapshot, sourceTowerId: string): boolean {
    const sourceTower = snapshot.towers.find((tower) => tower.id === sourceTowerId);

    return !sourceTower || sourceTower.attackKind === "bullet";
  }

  /** Clears de-duplication sets when the coordinator swaps to a fresh run. */
  private resetSeenEventsForFreshRun(snapshot: RunSnapshot): void {
    const tickWentBackwards = this.lastSnapshotTick !== null && snapshot.tick < this.lastSnapshotTick;
    const emptyFreshSnapshot = snapshot.tick === 0 && snapshot.projectiles.length === 0 && snapshot.combatEffects.length === 0;

    if (tickWentBackwards || emptyFreshSnapshot) {
      this.seenProjectileIds.clear();
      this.seenCombatEffectIds.clear();
    }
  }

  /** Plays one registered sound while isolating library failures from gameplay. */
  private playSound(soundKey: CombatSoundKey, forceSingleInstance = false): void {
    const definition = SOUND_DEFINITIONS_BY_KEY.get(soundKey);

    if (!definition || !this.available) {
      return;
    }

    try {
      this.soundLibrary.play(definition.alias, {
        volume: definition.volume,
        singleInstance: forceSingleInstance || definition.key === "laserFire"
      });
    } catch {
      this.available = false;
    }
  }
}

/** Builds one static sound definition with a project-scoped alias. */
function defineSound(
  key: CombatSoundKey,
  duration: number,
  volume: number,
  tones: readonly ToneDefinition[],
  noiseGain: number,
  seed: number,
  attack: number,
  release: number
): SoundDefinition {
  return {
    key,
    alias: `${AUDIO_ALIAS_PREFIX}${key}`,
    duration,
    volume,
    tones,
    noiseGain,
    seed,
    attack,
    release
  };
}

/** Generates a base64 WAV data URI for one procedural sound definition. */
export function createProceduralSoundDataUri(definition: SoundDefinition): string {
  const sampleCount = Math.max(1, Math.floor(definition.duration * SAMPLE_RATE));
  const dataBytes = sampleCount * 2;
  const bytes = new Uint8Array(44 + dataBytes);
  const phases = definition.tones.map(() => 0);

  writeString(bytes, 0, "RIFF");
  writeUint32(bytes, 4, 36 + dataBytes);
  writeString(bytes, 8, "WAVE");
  writeString(bytes, 12, "fmt ");
  writeUint32(bytes, 16, 16);
  writeUint16(bytes, 20, 1);
  writeUint16(bytes, 22, 1);
  writeUint32(bytes, 24, SAMPLE_RATE);
  writeUint32(bytes, 28, SAMPLE_RATE * 2);
  writeUint16(bytes, 32, 2);
  writeUint16(bytes, 34, 16);
  writeString(bytes, 36, "data");
  writeUint32(bytes, 40, dataBytes);

  for (let sampleIndex = 0; sampleIndex < sampleCount; sampleIndex += 1) {
    const time = sampleIndex / SAMPLE_RATE;
    const ratio = sampleCount <= 1 ? 1 : sampleIndex / (sampleCount - 1);
    const envelope = getEnvelope(time, definition.duration, definition.attack, definition.release);
    let sample = deterministicNoise(sampleIndex, definition.seed) * definition.noiseGain;

    for (let toneIndex = 0; toneIndex < definition.tones.length; toneIndex += 1) {
      const tone = definition.tones[toneIndex]!;
      const frequency = lerp(tone.startHz, tone.endHz, ratio);
      const phase = (phases[toneIndex] ?? 0) + (Math.PI * 2 * frequency) / SAMPLE_RATE;
      phases[toneIndex] = phase;
      sample += sampleWave(phase, tone.wave) * tone.gain;
    }

    const normalized = clamp(sample * envelope * 0.72, -1, 1);
    writeInt16(bytes, 44 + sampleIndex * 2, Math.round(normalized * 32_767));
  }

  return `data:audio/wav;base64,${encodeBase64(bytes)}`;
}

/** Applies a short attack and release envelope so generated tones do not click. */
function getEnvelope(time: number, duration: number, attack: number, release: number): number {
  const attackRatio = attack <= 0 ? 1 : Math.min(1, time / attack);
  const releaseRatio = release <= 0 ? 1 : Math.min(1, Math.max(0, duration - time) / release);

  return Math.min(attackRatio, releaseRatio);
}

/** Returns one oscillator sample for the requested waveform. */
function sampleWave(phase: number, wave: WaveShape): number {
  if (wave === "square") {
    return Math.sin(phase) >= 0 ? 1 : -1;
  }

  if (wave === "triangle") {
    return (2 / Math.PI) * Math.asin(Math.sin(phase));
  }

  return Math.sin(phase);
}

/** Generates repeatable noise without relying on browser randomness. */
function deterministicNoise(sampleIndex: number, seed: number): number {
  const value = Math.sin((sampleIndex + 1) * (seed + 12.9898)) * 43_758.5453;

  return (value - Math.floor(value)) * 2 - 1;
}

/** Interpolates between two numeric endpoints. */
function lerp(start: number, end: number, ratio: number): number {
  return start + (end - start) * ratio;
}

/** Clamps a generated sample into the signed PCM range. */
function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/** Writes an ASCII chunk identifier into the WAV byte buffer. */
function writeString(bytes: Uint8Array, offset: number, value: string): void {
  for (let index = 0; index < value.length; index += 1) {
    bytes[offset + index] = value.charCodeAt(index);
  }
}

/** Writes an unsigned 16-bit little-endian integer. */
function writeUint16(bytes: Uint8Array, offset: number, value: number): void {
  bytes[offset] = value & 0xff;
  bytes[offset + 1] = (value >> 8) & 0xff;
}

/** Writes an unsigned 32-bit little-endian integer. */
function writeUint32(bytes: Uint8Array, offset: number, value: number): void {
  bytes[offset] = value & 0xff;
  bytes[offset + 1] = (value >> 8) & 0xff;
  bytes[offset + 2] = (value >> 16) & 0xff;
  bytes[offset + 3] = (value >> 24) & 0xff;
}

/** Writes a signed 16-bit little-endian PCM sample. */
function writeInt16(bytes: Uint8Array, offset: number, value: number): void {
  const normalized = value < 0 ? 0x10000 + value : value;

  writeUint16(bytes, offset, normalized);
}

/** Encodes bytes as base64 without depending on Node-specific globals. */
function encodeBase64(bytes: Uint8Array): string {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let output = "";

  for (let index = 0; index < bytes.length; index += 3) {
    const first = bytes[index]!;
    const second = bytes[index + 1];
    const third = bytes[index + 2];
    const hasSecond = second !== undefined;
    const hasThird = third !== undefined;
    const triplet = (first << 16) | ((second ?? 0) << 8) | (third ?? 0);

    output += alphabet[(triplet >> 18) & 0x3f];
    output += alphabet[(triplet >> 12) & 0x3f];
    output += hasSecond ? alphabet[(triplet >> 6) & 0x3f] : "=";
    output += hasThird ? alphabet[triplet & 0x3f] : "=";
  }

  return output;
}

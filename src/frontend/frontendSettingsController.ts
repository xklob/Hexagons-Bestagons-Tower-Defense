/**
 * Browser-only settings state for the gameplay command shell.
 *
 * The simulation stays fixed-step and snapshot-driven. This controller keeps
 * transient UI preferences, including the achieved FPS readout derived from
 * real browser frame timing, out of authoritative backend state.
 */

import type { FrontendSettingsViewState } from "./types.js";

const FPS_SMOOTHING_WEIGHT = 0.15;
const MIN_DISPLAY_FPS = 1;
const MAX_DISPLAY_FPS = 999;

/** Owns session-local command-shell settings and achieved framerate sampling. */
export class FrontendSettingsController {
  private menuOpen = false;
  private showFps = false;
  private smoothedFps: number | null = null;

  /** Returns immutable state for command-shell rendering and test inspection. */
  readViewState(): FrontendSettingsViewState {
    return {
      menuOpen: this.menuOpen,
      showFps: this.showFps,
      fpsLabel: this.formatFpsLabel()
    };
  }

  /** Opens or closes the settings menu without changing individual settings. */
  toggleMenu(): void {
    this.menuOpen = !this.menuOpen;
  }

  /** Enables or disables the FPS readout shown beside the game title. */
  toggleFpsIndicator(): void {
    this.showFps = !this.showFps;
  }

  /** Closes transient menu UI when another screen takes ownership. */
  closeMenu(): void {
    this.menuOpen = false;
  }

  /** Records one browser frame duration and updates the smoothed achieved FPS. */
  recordFrame(deltaMS: number): void {
    if (!Number.isFinite(deltaMS) || deltaMS <= 0) {
      return;
    }

    const measuredFps = clamp(1000 / deltaMS, MIN_DISPLAY_FPS, MAX_DISPLAY_FPS);
    this.smoothedFps = this.smoothedFps === null ? measuredFps : this.smoothedFps * (1 - FPS_SMOOTHING_WEIGHT) + measuredFps * FPS_SMOOTHING_WEIGHT;
  }

  /** Formats the current sample for compact top-rail display. */
  private formatFpsLabel(): string {
    if (this.smoothedFps === null) {
      return "FPS --";
    }

    return `FPS ${Math.round(this.smoothedFps)}`;
  }
}

/** Bounds noisy browser frame measurements before display smoothing. */
function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

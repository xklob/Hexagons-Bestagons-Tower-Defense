/**
 * Shared timing constants for the fixed-step headless simulation.
 *
 * `RunController.tick()` uses `FIXED_DT` by default so tests and callers can
 * drive deterministic 60 Hz updates without repeating the conversion.
 */

/** Number of simulation ticks that represent one second of game time. */
export const TICK_RATE = 60;

/** Duration, in seconds, of one default fixed simulation tick. */
export const FIXED_DT = 1 / TICK_RATE;

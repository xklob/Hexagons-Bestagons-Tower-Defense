/** Frontend-only playback speed options for the browser ticker. */
export const GAME_SPEED_MULTIPLIERS = [0.5, 1, 2, 4] as const;

/** Supported game-speed multipliers exposed in the command shell. */
export type GameSpeedMultiplier = (typeof GAME_SPEED_MULTIPLIERS)[number];

/** Returns whether a numeric value is one of the supported speed multipliers. */
export function isGameSpeedMultiplier(value: number): value is GameSpeedMultiplier {
  return GAME_SPEED_MULTIPLIERS.includes(value as GameSpeedMultiplier);
}

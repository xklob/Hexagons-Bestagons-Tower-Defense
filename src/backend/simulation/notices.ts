/**
 * Structured notice helpers for simulation command feedback.
 *
 * Simulation notices are machine-readable records consumed by snapshots and
 * translated by frontend code. This module centralizes optional-field handling
 * so systems omit undefined values under TypeScript's exact optional property
 * rules.
 */

import type { EntityId, GameState, SimulationNotice, SimulationNoticeCode, TileId } from "../game/types.js";

/** Adds a structured simulation notice without embedding human-facing UI text. */
export function pushNotice(
  state: GameState,
  code: SimulationNoticeCode,
  commandId?: string,
  tileId?: TileId,
  towerId?: EntityId
): void {
  const notice: SimulationNotice = {
    code,
    tick: state.tick
  };

  // Optional fields are omitted instead of set to undefined so snapshots stay compact.
  if (commandId !== undefined) {
    notice.commandId = commandId;
  }

  if (tileId !== undefined) {
    notice.tileId = tileId;
  }

  if (towerId !== undefined) {
    notice.towerId = towerId;
  }

  state.notices.push(notice);
}

/**
 * Public run-control facade for the headless simulation.
 *
 * The rest of the simulation mutates `GameState` directly, but callers should
 * use this controller instead: enqueue commands, optionally apply them without
 * advancing time, advance a fixed or supplied tick duration, and read the latest
 * immutable-facing snapshot.
 */

import { createDefaultGameState } from "./createDefaultGameState.js";
import { buildSnapshot } from "./snapshot.js";
import { Simulation } from "../simulation/Simulation.js";
import { FIXED_DT } from "../simulation/constants.js";
import type { GameCommand, GameState, RunSnapshot } from "./types.js";

/** Coordinates command input, ordered simulation ticks, and snapshot output for one run. */
export class RunController {
  private readonly commandQueue: GameCommand[] = [];
  private readonly simulation = new Simulation();
  private readonly state: GameState;
  private snapshot: RunSnapshot;

  /** Creates a run around the default state unless a test or caller supplies a custom state. */
  constructor(initialState: GameState = createDefaultGameState()) {
    this.state = initialState;
    this.snapshot = buildSnapshot(this.state);
  }

  /** Queues a command so it is applied at the start of the next simulation tick. */
  enqueueCommand(command: GameCommand): void {
    this.commandQueue.push(command);
  }

  /**
   * Applies queued commands without running autonomous simulation systems.
   *
   * This keeps command validation and mutation in the same backend boundary as a
   * normal tick while letting paused browser workflows update snapshots without
   * moving enemies, aging effects, cooling towers down, or firing ready towers.
   */
  applyQueuedCommands(): void {
    const commands = this.commandQueue.splice(0);
    this.simulation.applyCommands(this.state, commands);
    this.snapshot = buildSnapshot(this.state);
  }

  /**
   * Advances the simulation once.
   *
   * Commands are drained before the tick so each command is applied exactly
   * once, then the cached snapshot is rebuilt from the mutated state.
   */
  tick(dt: number = FIXED_DT): void {
    const commands = this.commandQueue.splice(0);
    this.simulation.tick(this.state, commands, dt);
    this.snapshot = buildSnapshot(this.state);
  }

  /** Returns the latest snapshot without exposing the mutable `GameState`. */
  getSnapshot(): RunSnapshot {
    return this.snapshot;
  }
}

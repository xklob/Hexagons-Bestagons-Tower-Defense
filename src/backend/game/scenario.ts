/**
 * Scenario replay helper for deterministic headless simulation tests.
 *
 * A scenario is a named list of commands scheduled at fixed tick numbers.
 * The runner drives the public `RunController` API and records compact trace
 * frames so tests and future tools can compare behavior without reading
 * mutable `GameState` internals.
 */

import { createDefaultGameState } from "./createDefaultGameState.js";
import { RunController } from "./RunController.js";
import type { GameCommand, GameState, RunSnapshot, RunStatus, SimulationNotice } from "./types.js";

/** One command scheduled to be enqueued before a specific zero-based tick. */
export interface ScenarioCommand {
  atTick: number;
  command: GameCommand;
}

/** Complete description of a deterministic scenario run. */
export interface ScenarioDefinition {
  name: string;
  ticks: number;
  commands: ScenarioCommand[];
  createInitialState?: () => GameState;
}

/** Compact per-tick trace derived from the full public snapshot. */
export interface ScenarioTraceFrame {
  atTick: number;
  snapshotTick: number;
  status: RunStatus;
  health: number;
  money: number;
  enemyCount: number;
  towerCount: number;
  projectileCount: number;
  waveStatus: RunSnapshot["wave"]["status"];
  currentWaveNumber: number | null;
  totalWaves: number;
  remainingWaveEnemies: number;
  pathVersion: number;
  notices: SimulationNotice[];
}

/** Final result returned after a scenario has advanced its requested ticks. */
export interface ScenarioResult {
  name: string;
  finalSnapshot: RunSnapshot;
  trace: ScenarioTraceFrame[];
}

/**
 * Runs a scenario through the public controller and records one trace frame per tick.
 *
 * Commands scheduled for the same tick are enqueued in the same order they
 * appear in the definition, then exactly one simulation tick is advanced.
 */
export function runScenario(definition: ScenarioDefinition): ScenarioResult {
  validateScenarioDefinition(definition);

  const commandsByTick = groupCommandsByTick(definition);
  const initialState = definition.createInitialState?.() ?? createDefaultGameState();
  const run = new RunController(initialState);
  const trace: ScenarioTraceFrame[] = [];

  for (let atTick = 0; atTick < definition.ticks; atTick += 1) {
    for (const command of commandsByTick.get(atTick) ?? []) {
      run.enqueueCommand(command);
    }

    run.tick();
    trace.push(buildTraceFrame(atTick, run.getSnapshot()));
  }

  return {
    name: definition.name,
    finalSnapshot: run.getSnapshot(),
    trace
  };
}

/** Validates tick counts and command schedules before any simulation state mutates. */
function validateScenarioDefinition(definition: ScenarioDefinition): void {
  if (!Number.isInteger(definition.ticks) || definition.ticks < 0) {
    throw new RangeError("Scenario ticks must be a non-negative integer.");
  }

  for (const scheduledCommand of definition.commands) {
    if (!Number.isInteger(scheduledCommand.atTick)) {
      throw new RangeError("Scenario command atTick values must be integers.");
    }

    if (scheduledCommand.atTick < 0 || scheduledCommand.atTick >= definition.ticks) {
      throw new RangeError("Scenario command atTick values must be within the executed tick range.");
    }
  }
}

/** Groups scheduled commands by tick while preserving their definition order. */
function groupCommandsByTick(definition: ScenarioDefinition): Map<number, GameCommand[]> {
  const commandsByTick = new Map<number, GameCommand[]>();

  for (const scheduledCommand of definition.commands) {
    const commands = commandsByTick.get(scheduledCommand.atTick);

    if (commands) {
      commands.push(scheduledCommand.command);
      continue;
    }

    commandsByTick.set(scheduledCommand.atTick, [scheduledCommand.command]);
  }

  return commandsByTick;
}

/** Reduces a full snapshot into stable counters and notices for replay comparisons. */
function buildTraceFrame(atTick: number, snapshot: RunSnapshot): ScenarioTraceFrame {
  return {
    atTick,
    snapshotTick: snapshot.tick,
    status: snapshot.status,
    health: snapshot.health,
    money: snapshot.money,
    enemyCount: snapshot.enemies.length,
    towerCount: snapshot.towers.length,
    projectileCount: snapshot.projectiles.length,
    waveStatus: snapshot.wave.status,
    currentWaveNumber: snapshot.wave.currentWaveNumber,
    totalWaves: snapshot.wave.totalWaves,
    remainingWaveEnemies: snapshot.wave.remainingEnemies,
    pathVersion: snapshot.board.pathVersion,
    notices: snapshot.notices.map((notice) => ({ ...notice }))
  };
}

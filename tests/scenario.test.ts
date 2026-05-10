/**
 * Behavior tests for EDHB's public scenario replay helper.
 *
 * These tests use `runScenario` the way future engine tooling would: define
 * scheduled public commands, run a fixed number of ticks, then inspect the
 * compact trace and final snapshot without reaching into simulation internals.
 */

import { describe, expect, it } from "vitest";
import { createDefaultGameState, createGameState, runScenario } from "../src/index.js";
import type { ScenarioDefinition } from "../src/index.js";

/** Verifies that scenarios can drive full public runs and expose useful traces. */
describe("scenario replay runner", () => {
  it("runs scheduled commands and returns the final snapshot plus one trace frame per tick", () => {
    const result = runScenario(basicWinScenario());

    expect(result.name).toBe("basic win");
    expect(result.trace).toHaveLength(1501);
    expect(result.trace[0]).toMatchObject({
      atTick: 0,
      snapshotTick: 1,
      towerCount: 0,
      money: 100,
      waveStatus: "spawning",
      totalWaves: 1
    });
    expect(result.finalSnapshot.status).toBe("won");
    expect(result.finalSnapshot.health).toBe(990);
    expect(result.finalSnapshot.money).toBe(100);
  });

  it("produces deterministic results for identical scenario definitions", () => {
    expect(JSON.stringify(runScenario(basicWinScenario()))).toBe(JSON.stringify(runScenario(basicWinScenario())));
  });

  it("preserves same-tick command ordering from the scenario definition", () => {
    const result = runScenario({
      name: "same tick build ordering",
      ticks: 1,
      commands: [
        { atTick: 0, command: { type: "buildTower", tileId: "-2,-2", commandId: "first" } },
        { atTick: 0, command: { type: "buildTower", tileId: "-2,-2", commandId: "second" } }
      ],
      createInitialState: () => createGameState({ shape: "square", radius: 2 })
    });

    expect(result.finalSnapshot.towers.map((tower) => tower.tileId)).toEqual(["-2,-2"]);
    expect(result.trace[0]?.notices).toContainEqual({
      code: "buildRejectedTileUnavailable",
      commandId: "second",
      tileId: "-2,-2",
      tick: 0
    });
  });

  it("records rejected no-path builds in the trace", () => {
    const result = runScenario({
      name: "blocked route rejection",
      ticks: 5,
      commands: [
        { atTick: 0, command: { type: "buildTower", tileId: "-1,0", commandId: "block-center" } },
        { atTick: 1, command: { type: "buildTower", tileId: "-1,-1", commandId: "block-upper" } },
        { atTick: 2, command: { type: "buildTower", tileId: "-1,1", commandId: "block-lower" } },
        { atTick: 3, command: { type: "buildTower", tileId: "-1,-2", commandId: "block-corner" } },
        { atTick: 4, command: { type: "buildTower", tileId: "-1,2", commandId: "block-final" } }
      ],
      createInitialState: () => createGameState({ shape: "square", radius: 2 })
    });

    expect(result.finalSnapshot.towers.map((tower) => tower.tileId)).toEqual(["-1,0", "-1,-1", "-1,1", "-1,-2"]);
    expect(result.trace[4]?.notices).toContainEqual({
      code: "buildRejectedNoPath",
      commandId: "block-final",
      tileId: "-1,2",
      tick: 4
    });
  });

  it("captures active enemy reroutes from scheduled build commands", () => {
    const result = runScenario({
      name: "active reroute",
      ticks: 2,
      commands: [
        { atTick: 0, command: { type: "startRun", commandId: "run" } },
        { atTick: 1, command: { type: "buildTower", tileId: "-1,0", commandId: "reroute" } }
      ],
      createInitialState: () => createGameState({ shape: "square", radius: 2 })
    });

    expect(result.trace[0]?.enemyCount).toBe(1);
    expect(result.finalSnapshot.notices).toEqual([]);
    expect(result.finalSnapshot.towers[0]?.tileId).toBe("-1,0");
    expect(result.finalSnapshot.enemies[0]?.route).not.toContain("-1,0");
  });

  it("uses a custom initial state factory for focused engine scenarios", () => {
    const result = runScenario({
      name: "single leak loss",
      ticks: 1,
      commands: [{ atTick: 0, command: { type: "startRun", commandId: "run" } }],
      createInitialState: () => createFastLeakState(1, 1)
    });

    expect(result.finalSnapshot.status).toBe("lost");
    expect(result.finalSnapshot.health).toBe(0);
    expect(result.finalSnapshot.enemies).toHaveLength(0);
  });

  it("records deterministic wave progression through auto-advanced waves", () => {
    const scenario: ScenarioDefinition = {
      name: "two fast leak waves",
      ticks: 3600,
      commands: [{ atTick: 0, command: { type: "startRun", commandId: "run" } }],
      createInitialState: () => createFastLeakState(2, 1000)
    };
    const result = runScenario(scenario);

    expect(JSON.stringify(result)).toBe(JSON.stringify(runScenario(scenario)));
    expect(result.trace.some((frame) => frame.waveStatus === "waiting" && frame.currentWaveNumber === 2)).toBe(true);
    expect(result.finalSnapshot.status).toBe("won");
    expect(result.finalSnapshot.wave).toMatchObject({
      status: "complete",
      currentWaveNumber: 2,
      totalWaves: 2
    });
  });

  it("rejects invalid scenario definitions before running ticks", () => {
    expect(() => runScenario({ name: "negative ticks", ticks: -1, commands: [] })).toThrow(RangeError);
    expect(() => runScenario({ name: "fractional ticks", ticks: 1.5, commands: [] })).toThrow(RangeError);
    expect(() =>
      runScenario({
        name: "out of range command",
        ticks: 1,
        commands: [{ atTick: 1, command: { type: "startRun" } }]
      })
    ).toThrow(RangeError);
    expect(() =>
      runScenario({
        name: "fractional command tick",
        ticks: 1,
        commands: [{ atTick: 0.5, command: { type: "startRun" } }]
      })
    ).toThrow(RangeError);
  });
});

/** Scenario that mirrors the existing public full-wave win regression. */
function basicWinScenario(): ScenarioDefinition {
  return {
    name: "basic win",
    ticks: 1501,
    commands: [{ atTick: 0, command: { type: "startRun", commandId: "run" } }],
    createInitialState: () => createFastLeakState(1, 1000)
  };
}

/** Creates a state where spawned enemies leak immediately so scenario wave tests run quickly. */
function createFastLeakState(totalWaves: number, health: number): ReturnType<typeof createDefaultGameState> {
  const state = createDefaultGameState();

  state.player.health = health;
  state.wave.totalWaves = totalWaves;
  state.board.currentPath = [state.board.entranceTileId];

  return state;
}

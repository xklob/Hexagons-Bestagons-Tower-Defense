/**
 * Behavior tests for EDHB's public scenario replay helper.
 *
 * These tests use `runScenario` the way future engine tooling would: define
 * scheduled public commands, run a fixed number of ticks, then inspect the
 * compact trace and final snapshot without reaching into simulation internals.
 */

import { describe, expect, it } from "vitest";
import { createDefaultGameState, runScenario } from "../src/index.js";
import type { ScenarioDefinition } from "../src/index.js";

/** Verifies that scenarios can drive full public runs and expose useful traces. */
describe("scenario replay runner", () => {
  it("runs scheduled commands and returns the final snapshot plus one trace frame per tick", () => {
    const result = runScenario(basicWinScenario());

    expect(result.name).toBe("basic win");
    expect(result.trace).toHaveLength(601);
    expect(result.trace[0]).toMatchObject({
      atTick: 0,
      snapshotTick: 1,
      towerCount: 1,
      money: 90
    });
    expect(result.finalSnapshot.status).toBe("won");
    expect(result.finalSnapshot.health).toBe(10);
    expect(result.finalSnapshot.money).toBe(105);
  });

  it("produces deterministic results for identical scenario definitions", () => {
    expect(JSON.stringify(runScenario(basicWinScenario()))).toBe(JSON.stringify(runScenario(basicWinScenario())));
  });

  it("preserves same-tick command ordering from the scenario definition", () => {
    const result = runScenario({
      name: "same tick build ordering",
      ticks: 1,
      commands: [
        { atTick: 0, command: { type: "buildTower", tileId: "2,0", commandId: "first" } },
        { atTick: 0, command: { type: "buildTower", tileId: "2,0", commandId: "second" } }
      ]
    });

    expect(result.finalSnapshot.towers.map((tower) => tower.tileId)).toEqual(["2,0"]);
    expect(result.trace[0]?.notices).toContainEqual({
      code: "buildRejectedTileUnavailable",
      commandId: "second",
      tileId: "2,0",
      tick: 0
    });
  });

  it("records rejected no-path builds in the trace", () => {
    const result = runScenario({
      name: "blocked route rejection",
      ticks: 3,
      commands: [
        { atTick: 0, command: { type: "buildTower", tileId: "1,1", commandId: "block-center" } },
        { atTick: 1, command: { type: "buildTower", tileId: "1,0", commandId: "block-upper" } },
        { atTick: 2, command: { type: "buildTower", tileId: "1,2", commandId: "block-lower" } }
      ]
    });

    expect(result.finalSnapshot.towers.map((tower) => tower.tileId)).toEqual(["1,1", "1,0"]);
    expect(result.trace[2]?.notices).toContainEqual({
      code: "buildRejectedNoPath",
      commandId: "block-lower",
      tileId: "1,2",
      tick: 2
    });
  });

  it("captures active enemy reroutes from scheduled build commands", () => {
    const result = runScenario({
      name: "active reroute",
      ticks: 2,
      commands: [
        { atTick: 0, command: { type: "startWave", commandId: "wave" } },
        { atTick: 1, command: { type: "buildTower", tileId: "2,1", commandId: "reroute" } }
      ]
    });

    expect(result.trace[0]?.enemyCount).toBe(1);
    expect(result.finalSnapshot.notices).toEqual([]);
    expect(result.finalSnapshot.towers[0]?.tileId).toBe("2,1");
    expect(result.finalSnapshot.enemies[0]?.route).not.toContain("2,1");
  });

  it("uses a custom initial state factory for focused engine scenarios", () => {
    const result = runScenario({
      name: "single leak loss",
      ticks: 400,
      commands: [{ atTick: 0, command: { type: "startWave", commandId: "wave" } }],
      createInitialState: () => {
        const state = createDefaultGameState();
        state.player.health = 1;
        state.wave.totalEnemies = 1;
        return state;
      }
    });

    expect(result.finalSnapshot.status).toBe("lost");
    expect(result.finalSnapshot.health).toBe(0);
    expect(result.finalSnapshot.enemies).toHaveLength(0);
  });

  it("rejects invalid scenario definitions before running ticks", () => {
    expect(() => runScenario({ name: "negative ticks", ticks: -1, commands: [] })).toThrow(RangeError);
    expect(() => runScenario({ name: "fractional ticks", ticks: 1.5, commands: [] })).toThrow(RangeError);
    expect(() =>
      runScenario({
        name: "out of range command",
        ticks: 1,
        commands: [{ atTick: 1, command: { type: "startWave" } }]
      })
    ).toThrow(RangeError);
    expect(() =>
      runScenario({
        name: "fractional command tick",
        ticks: 1,
        commands: [{ atTick: 0.5, command: { type: "startWave" } }]
      })
    ).toThrow(RangeError);
  });
});

/** Scenario that mirrors the existing public full-wave win regression. */
function basicWinScenario(): ScenarioDefinition {
  return {
    name: "basic win",
    ticks: 601,
    commands: [
      { atTick: 0, command: { type: "buildTower", tileId: "1,0", commandId: "tower" } },
      { atTick: 1, command: { type: "startWave", commandId: "wave" } }
    ]
  };
}

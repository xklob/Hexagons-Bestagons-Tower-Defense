/**
 * Behavior tests for EDHB's custom-authored map support.
 *
 * These tests validate the public map definition API and then drive authored
 * boards through `RunController` so custom topology proves playable through the
 * same command, tick, and snapshot boundary as generated maps.
 */

import { describe, expect, it } from "vitest";
import { readProjectAuthoredMapCatalog } from "../dev/projectAuthoredMapFiles.js";
import {
  MAX_AUTHORED_MAP_TILES,
  MIN_AUTHORED_MAP_TILES,
  RunController,
  createAuthoredBoard,
  createGameStateFromAuthoredMap,
  parseAuthoredMapJson,
  stringifyAuthoredMapDefinition,
  validateAuthoredMapCatalog,
  validateAuthoredMapDefinition
} from "../src/index.js";
import type { AuthoredMapDefinition } from "../src/index.js";

/** Verifies custom map definitions before simulation systems consume them. */
describe("authored maps", () => {
  it("ships valid project-authored JSON maps with unique ids", async () => {
    const projectMaps = await readProjectAuthoredMapCatalog();

    expect(projectMaps.length).toBeGreaterThanOrEqual(2);
    expect(projectMaps.map((map) => map.id)).toEqual(expect.arrayContaining(["crooked-crossing", "training-pass"]));
    expect(validateAuthoredMapCatalog(projectMaps)).toEqual(projectMaps);
    expect(new Set(projectMaps.map((map) => map.id)).size).toBe(projectMaps.length);
  });

  it("creates a board with authored source metadata and non-buildable endpoints", () => {
    const board = createAuthoredBoard(playableLineMap());

    expect(board.mapSource).toEqual({
      kind: "authored",
      id: "line-test",
      label: "Line Test"
    });
    expect(board.mapSettings).toBeNull();
    expect(Object.keys(board.tiles)).toHaveLength(5);
    expect(board.entranceTileId).toBe("-2,0");
    expect(board.goalTileId).toBe("2,0");
    expect(board.tiles["-2,0"]?.buildable).toBe(false);
    expect(board.tiles["2,0"]?.buildable).toBe(false);
    expect(board.tiles["0,0"]?.buildable).toBe(true);
  });

  it("normalizes clipboard JSON into stable sorted authored map data", () => {
    const parsed = parseAuthoredMapJson(
      JSON.stringify({
        label: "  Pasted Map  ",
        id: " pasted ",
        entrance: { q: -2, r: 0 },
        goal: { q: 2, r: 0 },
        tiles: [
          { q: 2, r: 0 },
          { q: 0, r: 0 },
          { q: -2, r: 0 },
          { q: 1, r: 0, buildable: false },
          { q: -1, r: 0 }
        ]
      })
    );

    expect(parsed).toMatchObject({
      id: "pasted",
      label: "Pasted Map",
      entrance: { q: -2, r: 0 },
      goal: { q: 2, r: 0 }
    });
    expect(parsed.tiles.map((tile) => `${tile.q},${tile.r}`)).toEqual(["-2,0", "-1,0", "0,0", "1,0", "2,0"]);
    expect(parsed.tiles.find((tile) => tile.q === 2 && tile.r === 0)?.buildable).toBe(false);
    expect(stringifyAuthoredMapDefinition(parsed)).toContain('"label": "Pasted Map"');
  });

  it("rejects definitions that are duplicated, undersized, missing endpoints, or disconnected", () => {
    expect(MIN_AUTHORED_MAP_TILES).toBe(5);
    expect(MAX_AUTHORED_MAP_TILES).toBe(250);
    expect(() =>
      validateAuthoredMapDefinition({
        ...playableLineMap(),
        tiles: [
          { q: -2, r: 0 },
          { q: -2, r: 0 },
          { q: -1, r: 0 },
          { q: 0, r: 0 },
          { q: 2, r: 0 }
        ]
      })
    ).toThrow(/duplicate tile/);
    expect(() =>
      validateAuthoredMapDefinition({
        ...playableLineMap(),
        tiles: [
          { q: -2, r: 0 },
          { q: -1, r: 0 },
          { q: 0, r: 0 },
          { q: 2, r: 0 }
        ]
      })
    ).toThrow(/between 5 and 250/);
    expect(() =>
      validateAuthoredMapDefinition({
        ...playableLineMap(),
        goal: { q: 9, r: 9 }
      })
    ).toThrow(/goal tile "9,9" must be present/);
    expect(() =>
      validateAuthoredMapDefinition({
        ...playableLineMap(),
        tiles: [
          { q: -2, r: 0 },
          { q: -1, r: 0 },
          { q: 0, r: 1 },
          { q: 1, r: 1 },
          { q: 2, r: 0 }
        ]
      })
    ).toThrow(/entrance-to-goal path/);
  });

  it("plays authored maps through RunController and exposes authored snapshot source", () => {
    const run = new RunController(createGameStateFromAuthoredMap(playableLineMap()));

    expect(run.getSnapshot().board.mapSource).toEqual({
      kind: "authored",
      id: "line-test",
      label: "Line Test"
    });
    expect(run.getSnapshot().board.mapSettings).toBeNull();
    expect(run.getSnapshot().board.currentPath).toEqual(["-2,0", "-1,0", "0,0", "1,0", "2,0"]);

    run.enqueueCommand({ type: "startRun", commandId: "authored-start" });
    run.tick();

    expect(run.getSnapshot().status).toBe("running");
    expect(run.getSnapshot().enemies[0]).toMatchObject({
      currentTileId: "-2,0",
      route: ["-2,0", "-1,0", "0,0", "1,0", "2,0"]
    });
  });

  it("rejects tower builds that would block the only authored map route", () => {
    const run = new RunController(createGameStateFromAuthoredMap(playableLineMap()));

    run.enqueueCommand({ type: "buildTower", tileId: "0,0", commandId: "block-only-route" });
    run.tick();

    expect(run.getSnapshot().towers).toHaveLength(0);
    expect(run.getSnapshot().notices).toContainEqual({
      code: "buildRejectedNoPath",
      commandId: "block-only-route",
      tileId: "0,0",
      tick: 0
    });
  });
});

/** Small valid custom map whose middle tiles form the only entrance-to-goal route. */
function playableLineMap(): AuthoredMapDefinition {
  return {
    id: "line-test",
    label: "Line Test",
    entrance: { q: -2, r: 0 },
    goal: { q: 2, r: 0 },
    tiles: [
      { q: -2, r: 0 },
      { q: -1, r: 0 },
      { q: 0, r: 0 },
      { q: 1, r: 0 },
      { q: 2, r: 0 }
    ]
  };
}

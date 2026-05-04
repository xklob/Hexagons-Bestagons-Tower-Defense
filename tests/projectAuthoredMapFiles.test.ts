/**
 * Tests for EDHB's local project-authored map file catalog.
 *
 * The browser can only write these files through the Vite dev-server API, but
 * these focused tests exercise the shared filesystem helpers directly so index
 * updates, slugging, overwrite behavior, and deletion stay deterministic.
 */

import { readFile, rm } from "node:fs/promises";
import { afterEach, describe, expect, it } from "vitest";
import {
  deleteProjectAuthoredMap,
  parseProjectAuthoredMapIndex,
  readProjectAuthoredMapIndex,
  saveProjectAuthoredMap,
  slugifyProjectAuthoredMapName
} from "../dev/projectAuthoredMapFiles.js";
import type { AuthoredMapDefinition } from "../src/index.js";

const tempDirectories: URL[] = [];

describe("project authored map files", () => {
  afterEach(async () => {
    await Promise.all(tempDirectories.splice(0).map((directory) => rm(directory, { force: true, recursive: true })));
  });

  it("slugifies save names into stable project map ids", () => {
    expect(slugifyProjectAuthoredMapName("  My First Map!  ")).toBe("my-first-map");
    expect(slugifyProjectAuthoredMapName("Lane_02")).toBe("lane-02");
    expect(() => slugifyProjectAuthoredMapName("!!!")).toThrow(/letter or number/);
  });

  it("saves one map file and keeps the index sorted", async () => {
    const directory = createTempDirectoryUrl();
    const result = await saveProjectAuthoredMap({ name: "Beta Path", definition: playableLineMap() }, directory);
    await saveProjectAuthoredMap({ name: "Alpha Path", definition: playableLineMap() }, directory);

    expect(result.map).toMatchObject({
      id: "beta-path",
      label: "Beta Path"
    });
    expect(await readProjectAuthoredMapIndex(directory)).toEqual({
      maps: [
        { id: "alpha-path", label: "Alpha Path", file: "alpha-path.json" },
        { id: "beta-path", label: "Beta Path", file: "beta-path.json" }
      ]
    });
    expect(JSON.parse(await readFile(new URL("beta-path.json", directory), "utf8"))).toMatchObject({
      id: "beta-path",
      label: "Beta Path"
    });
  });

  it("rejects duplicate saves until overwrite is requested", async () => {
    const directory = createTempDirectoryUrl();

    await saveProjectAuthoredMap({ name: "Overwrite Me", definition: playableLineMap() }, directory);
    await expect(saveProjectAuthoredMap({ name: "Overwrite Me", definition: playableLineMap() }, directory)).rejects.toMatchObject({
      statusCode: 409
    });

    const result = await saveProjectAuthoredMap(
      {
        name: "Overwrite Me",
        definition: {
          ...playableLineMap(),
          goal: { q: 3, r: 0 },
          tiles: [...playableLineMap().tiles, { q: 3, r: 0 }]
        },
        overwrite: true
      },
      directory
    );

    expect(result.map.goal).toEqual({ q: 3, r: 0 });
    expect(await readProjectAuthoredMapIndex(directory)).toEqual({
      maps: [{ id: "overwrite-me", label: "Overwrite Me", file: "overwrite-me.json" }]
    });
  });

  it("deletes a map file and removes it from the index", async () => {
    const directory = createTempDirectoryUrl();

    await saveProjectAuthoredMap({ name: "Delete Me", definition: playableLineMap() }, directory);
    await expect(readFile(new URL("delete-me.json", directory), "utf8")).resolves.toContain('"id": "delete-me"');

    await expect(deleteProjectAuthoredMap("delete-me", directory)).resolves.toEqual({
      deletedId: "delete-me",
      maps: []
    });
    await expect(readFile(new URL("delete-me.json", directory), "utf8")).rejects.toMatchObject({ code: "ENOENT" });
    expect(await readProjectAuthoredMapIndex(directory)).toEqual({ maps: [] });
  });

  it("rejects unsafe or inconsistent index entries", () => {
    expect(() =>
      parseProjectAuthoredMapIndex({
        maps: [{ id: "bad/path", label: "Bad Path", file: "bad/path.json" }]
      })
    ).toThrow(/not safe/);
    expect(() =>
      parseProjectAuthoredMapIndex({
        maps: [{ id: "safe-id", label: "Mismatch", file: "other.json" }]
      })
    ).toThrow(/must match/);
  });
});

function createTempDirectoryUrl(): URL {
  const directory = new URL(`../node_modules/.tmp/edhb-project-maps-${Date.now()}-${Math.random().toString(16).slice(2)}/`, import.meta.url);
  tempDirectories.push(directory);
  return directory;
}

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

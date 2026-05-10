/**
 * Tests for EDHB's local Campaign level map file writer.
 *
 * The browser reaches this helper only through the Vite dev-server API. These
 * tests exercise the filesystem boundary directly so Campaign map saves remain
 * validated, level-id scoped, and safe to rerun in temporary directories.
 */

import { readFile, rm } from "node:fs/promises";
import { afterEach, describe, expect, it } from "vitest";
import { saveCampaignLevelMap } from "../dev/campaignLevelMapFiles.js";
import type { AuthoredMapDefinition } from "../src/index.js";

const tempDirectories: URL[] = [];

describe("campaign level map files", () => {
  afterEach(async () => {
    await Promise.all(tempDirectories.splice(0).map((directory) => rm(directory, { force: true, recursive: true })));
  });

  it("saves a validated map to the compiled level file", async () => {
    const directory = createTempDirectoryUrl();
    const result = await saveCampaignLevelMap("campaign-level-02", playableLineMap("draft-id", "Draft Label"), directory);

    expect(result).toMatchObject({
      map: {
        id: "campaign-level-02",
        label: "Level 2"
      },
      level: {
        id: "campaign-level-02",
        levelNumber: 2,
        label: "Level 2",
        file: "level-02.json"
      }
    });
    expect(JSON.parse(await readFile(new URL("level-02.json", directory), "utf8"))).toMatchObject({
      id: "campaign-level-02",
      label: "Level 2"
    });
  });

  it("rejects unknown levels and invalid authored maps", async () => {
    const directory = createTempDirectoryUrl();

    await expect(saveCampaignLevelMap("missing-level", playableLineMap(), directory)).rejects.toMatchObject({
      statusCode: 404
    });
    await expect(
      saveCampaignLevelMap(
        "campaign-level-01",
        {
          ...playableLineMap(),
          tiles: []
        },
        directory
      )
    ).rejects.toThrow(/between 5 and 250/);
  });
});

function createTempDirectoryUrl(): URL {
  const directory = new URL(`../node_modules/.tmp/edhb-campaign-maps-${Date.now()}-${Math.random().toString(16).slice(2)}/`, import.meta.url);
  tempDirectories.push(directory);
  return directory;
}

/** Small valid custom map whose middle tiles form the only entrance-to-goal route. */
function playableLineMap(id = "line-test", label = "Line Test"): AuthoredMapDefinition {
  return {
    id,
    label,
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

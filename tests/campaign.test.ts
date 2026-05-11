/**
 * Campaign behavior tests for EDHB's sequential level mode.
 *
 * These tests cover the compiled campaign catalog, checked-in placeholder map
 * files, per-run wave ownership, and browser-local progress helpers without
 * reaching through frontend shortcuts or mutating backend state directly.
 */

import { readFile } from "node:fs/promises";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CAMPAIGN_LEVELS,
  CAMPAIGN_LEVEL_COUNT,
  CAMPAIGN_WAVES_PER_LEVEL,
  RunController,
  createGameStateFromCampaignLevel,
  validateAuthoredMapCatalog,
  validateAuthoredMapDefinition
} from "../src/index.js";
import { getWaveEnemyCount, getWaveEnemyDurabilityMultiplier } from "../src/backend/game/content.js";
import {
  CampaignProgressStore,
  completeCampaignLevel,
  createDefaultCampaignProgress,
  parseCampaignProgress
} from "../src/frontend/campaignProgress.js";
import {
  CampaignClient,
  parseCampaignLevelIndex,
  parseCampaignLevelIndexEntry,
  parseCampaignLevelMapSaveResponse,
  readCampaignLevelMapApiError
} from "../src/frontend/campaignClient.js";
import { CampaignController } from "../src/frontend/campaignController.js";
import type { CampaignLevelData } from "../src/frontend/campaignClient.js";
import type { AuthoredMapDefinition } from "../src/index.js";

afterEach(() => {
  vi.unstubAllGlobals();
});

/** Verifies Campaign's compiled level and wave content. */
describe("campaign content", () => {
  it("defines twenty levels with twenty ramped waves each", () => {
    expect(CAMPAIGN_LEVELS).toHaveLength(CAMPAIGN_LEVEL_COUNT);

    for (const [index, level] of CAMPAIGN_LEVELS.entries()) {
      const levelNumber = index + 1;

      expect(level).toMatchObject({
        id: `campaign-level-${levelNumber.toString().padStart(2, "0")}`,
        levelNumber,
        label: `Level ${levelNumber}`,
        mapFile: `level-${levelNumber.toString().padStart(2, "0")}.json`
      });
      expect(level.waves).toHaveLength(CAMPAIGN_WAVES_PER_LEVEL);
      expect(level.waves.every((wave) => getWaveEnemyCount(wave) >= 10)).toBe(true);
      expect(level.waves.map((wave) => wave.enemyDurabilityMultiplier)).toEqual(
        Array.from({ length: CAMPAIGN_WAVES_PER_LEVEL }, (_, waveIndex) => getWaveEnemyDurabilityMultiplier(waveIndex + 1))
      );
    }

    expect(getWaveEnemyCount(CAMPAIGN_LEVELS[19]!.waves[19]!)).toBe(100);
    expect(CAMPAIGN_LEVELS[0]!.waves[0]!.spawnGroups.at(-1)).toMatchObject({
      enemyType: "drone",
      spawnInterval: 1.71
    });
    expect(CAMPAIGN_LEVELS[19]!.waves[19]!.spawnGroups[0]).toMatchObject({
      enemyType: "boss",
      spawnInterval: 2.16
    });
  });

  it("ships valid campaign map files that mirror the compiled catalog", async () => {
    const index = parseCampaignLevelIndex(JSON.parse(await readFile(new URL("../assets/campaign-levels/index.json", import.meta.url), "utf8")));
    const definitions: AuthoredMapDefinition[] = [];

    expect(index.levels).toHaveLength(CAMPAIGN_LEVEL_COUNT);

    for (const level of CAMPAIGN_LEVELS) {
      const entry = index.levels.find((candidate) => candidate.id === level.id);

      expect(entry).toEqual({
        id: level.id,
        levelNumber: level.levelNumber,
        label: level.label,
        file: level.mapFile
      });

      const map = validateAuthoredMapDefinition(
        JSON.parse(await readFile(new URL(`../assets/campaign-levels/${level.mapFile}`, import.meta.url), "utf8")) as AuthoredMapDefinition
      );

      expect(map.id).toBe(level.id);
      expect(map.label).toBe(level.label);
      definitions.push(map);
    }

    expect(validateAuthoredMapCatalog(definitions)).toEqual(definitions);
  });

  it("creates campaign runs with level metadata and custom per-run waves", async () => {
    const level = CAMPAIGN_LEVELS[19]!;
    const map = validateAuthoredMapDefinition(
      JSON.parse(await readFile(new URL(`../assets/campaign-levels/${level.mapFile}`, import.meta.url), "utf8")) as AuthoredMapDefinition
    );
    const run = new RunController(createGameStateFromCampaignLevel(level, map));

    expect(run.getSnapshot().campaign).toEqual({
      levelId: "campaign-level-20",
      levelNumber: 20,
      levelLabel: "Level 20",
      totalLevels: 20
    });
    expect(run.getSnapshot().wave.totalWaves).toBe(20);
    expect(run.getSnapshot().wave.nextWaveComposition.reduce((total, entry) => total + entry.enemyCount, 0)).toBeGreaterThan(10);

    run.enqueueCommand({ type: "startRun", commandId: "campaign-start" });
    run.tick();

    expect(run.getSnapshot().wave.currentWaveId).toBe("campaign-level-20-wave-01");
  });
});

/** Verifies local campaign progress persistence and sanitization. */
describe("campaign progress", () => {
  it("defaults to level one unlocked and unlocks the next level on completion", () => {
    const defaultProgress = createDefaultCampaignProgress(CAMPAIGN_LEVELS);
    const afterLevelOne = completeCampaignLevel(defaultProgress, "campaign-level-01", CAMPAIGN_LEVELS);

    expect(defaultProgress).toEqual({
      unlockedLevelIds: ["campaign-level-01"],
      completedLevelIds: []
    });
    expect(afterLevelOne.unlockedLevelIds).toEqual(["campaign-level-01", "campaign-level-02"]);
    expect(afterLevelOne.completedLevelIds).toEqual(["campaign-level-01"]);
  });

  it("sanitizes malformed, stale, and persisted progress values", () => {
    const storage = new MemoryStorage();
    const store = new CampaignProgressStore(storage);

    expect(parseCampaignProgress("{bad json", CAMPAIGN_LEVELS).unlockedLevelIds).toEqual(["campaign-level-01"]);

    storage.setItem(
      "edhb.campaignProgress.v1",
      JSON.stringify({
        unlockedLevelIds: ["missing", "campaign-level-03", "campaign-level-03"],
        completedLevelIds: ["campaign-level-02", 12]
      })
    );

    expect(store.load(CAMPAIGN_LEVELS)).toEqual({
      unlockedLevelIds: ["campaign-level-01", "campaign-level-03"],
      completedLevelIds: ["campaign-level-02"]
    });

    store.save(completeCampaignLevel(createDefaultCampaignProgress(CAMPAIGN_LEVELS), "campaign-level-01", CAMPAIGN_LEVELS), CAMPAIGN_LEVELS);
    expect(JSON.parse(storage.getItem("edhb.campaignProgress.v1") ?? "{}")).toMatchObject({
      unlockedLevelIds: ["campaign-level-01", "campaign-level-02"],
      completedLevelIds: ["campaign-level-01"]
    });
  });

  it("normalizes unknown completions and works without browser storage", () => {
    const store = new CampaignProgressStore(null);

    expect(completeCampaignLevel(createDefaultCampaignProgress(CAMPAIGN_LEVELS), "missing-level", CAMPAIGN_LEVELS)).toEqual({
      unlockedLevelIds: ["campaign-level-01"],
      completedLevelIds: []
    });
    expect(store.save(completeCampaignLevel(createDefaultCampaignProgress(CAMPAIGN_LEVELS), "campaign-level-01", CAMPAIGN_LEVELS), CAMPAIGN_LEVELS)).toEqual({
      unlockedLevelIds: ["campaign-level-01", "campaign-level-02"],
      completedLevelIds: ["campaign-level-01"]
    });
  });
});

/** Verifies browser campaign asset loading and frontend campaign state. */
describe("campaign frontend data", () => {
  it("reports invalid campaign index and map responses", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("missing", { status: 500 })));
    await expect(new CampaignClient().loadCampaignLevels()).rejects.toThrow(/index failed with HTTP 500/);

    vi.stubGlobal("fetch", vi.fn(async () => responseJson({ levels: "bad" })));
    await expect(new CampaignClient().loadCampaignLevels()).rejects.toThrow(/levels array/);

    vi.stubGlobal("fetch", vi.fn(async () => responseJson({ levels: [] })));
    await expect(new CampaignClient().loadCampaignLevels()).rejects.toThrow(/missing campaign-level-01/);
  });

  it("reports campaign index and map mismatches", async () => {
    const firstLevel = CAMPAIGN_LEVELS[0]!;
    const firstMap = await readCampaignMap(firstLevel.mapFile);

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);

        if (url.endsWith("/campaign-levels/index.json")) {
          return responseJson({
            levels: CAMPAIGN_LEVELS.map((level) => ({
              id: level.id,
              levelNumber: level.levelNumber,
              label: level.label,
              file: level.id === firstLevel.id ? "wrong-file.json" : level.mapFile
            }))
          });
        }

        return responseJson(firstMap);
      })
    );

    await expect(new CampaignClient().loadCampaignLevels()).rejects.toThrow(/does not match compiled campaign metadata/);

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);

        if (url.endsWith("/campaign-levels/index.json")) {
          return responseJson({
            levels: CAMPAIGN_LEVELS.map((level) => ({
              id: level.id,
              levelNumber: level.levelNumber,
              label: level.label,
              file: level.mapFile
            }))
          });
        }

        if (url.endsWith(firstLevel.mapFile)) {
          return responseJson({ ...firstMap, id: "wrong-id" });
        }

        return new Response("missing", { status: 404 });
      })
    );

    await expect(new CampaignClient().loadCampaignLevels()).rejects.toThrow(/has id "wrong-id"/);

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);

        if (url.endsWith("/campaign-levels/index.json")) {
          return responseJson({
            levels: CAMPAIGN_LEVELS.map((level) => ({
              id: level.id,
              levelNumber: level.levelNumber,
              label: level.label,
              file: level.mapFile
            }))
          });
        }

        return new Response("missing", { status: 404 });
      })
    );

    await expect(new CampaignClient().loadCampaignLevels()).rejects.toThrow(/map "level-01.json" failed with HTTP 404/);
  });

  it("validates campaign index entry fields", () => {
    expect(() => parseCampaignLevelIndexEntry(null, 0)).toThrow(/entry 0 must be an object/);
    expect(() => parseCampaignLevelIndexEntry({ id: "", levelNumber: 1, label: "Level 1", file: "level-01.json" }, 0)).toThrow(/id must be/);
    expect(() => parseCampaignLevelIndexEntry({ id: "campaign-level-01", levelNumber: 0, label: "Level 1", file: "level-01.json" }, 0)).toThrow(
      /levelNumber must be/
    );
  });

  it("validates local Campaign map save responses", () => {
    const map = validateAuthoredMapDefinition(playableLineMap("campaign-level-01", "Level 1"));

    expect(
      parseCampaignLevelMapSaveResponse({
        map,
        level: { id: "campaign-level-01", levelNumber: 1, label: "Level 1", file: "level-01.json" }
      })
    ).toEqual({
      map,
      level: { id: "campaign-level-01", levelNumber: 1, label: "Level 1", file: "level-01.json" }
    });
    expect(() => parseCampaignLevelMapSaveResponse({ map })).toThrow(/unexpected shape/);
  });

  it("detects local Campaign map write capabilities conservatively", async () => {
    const client = new CampaignClient();

    vi.stubGlobal("fetch", vi.fn(async () => responseJson({ writable: true })));
    await expect(client.loadCampaignLevelMapCapabilities()).resolves.toBe(true);

    vi.stubGlobal("fetch", vi.fn(async () => responseJson({ writable: true }, 404)));
    await expect(client.loadCampaignLevelMapCapabilities()).resolves.toBe(false);

    vi.stubGlobal("fetch", vi.fn(async () => responseJson({ writable: false })));
    await expect(client.loadCampaignLevelMapCapabilities()).resolves.toBe(false);

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("offline");
      })
    );
    await expect(client.loadCampaignLevelMapCapabilities()).resolves.toBe(false);
  });

  it("saves Campaign maps through the local API and reports server errors", async () => {
    const map = validateAuthoredMapDefinition(playableLineMap("campaign-level-01", "Level 1"));
    const client = new CampaignClient();

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      expect(String(input)).toBe("/__edhb/campaign-levels/campaign-level-01");
      expect(init).toMatchObject({ method: "POST" });
      expect(JSON.parse(String(init?.body))).toEqual({ definition: map });

      return responseJson({
        map,
        level: { id: "campaign-level-01", levelNumber: 1, label: "Level 1", file: "level-01.json" }
      });
    });

    vi.stubGlobal("fetch", fetchMock);
    await expect(client.requestCampaignLevelMapSave("campaign-level-01", map)).resolves.toEqual({
      map,
      level: { id: "campaign-level-01", levelNumber: 1, label: "Level 1", file: "level-01.json" }
    });

    vi.stubGlobal("fetch", vi.fn(async () => responseJson({ error: "invalid map" }, 400)));
    await expect(client.requestCampaignLevelMapSave("campaign-level-01", map)).rejects.toThrow("invalid map");

    await expect(readCampaignLevelMapApiError(new Response("not json", { status: 502 }))).resolves.toBe(
      "Campaign map request failed with HTTP 502."
    );
  });

  it("builds level-card state, blocks locked levels, and reports completion notices", async () => {
    const levels = await Promise.all(CAMPAIGN_LEVELS.slice(0, 3).map(async (definition) => ({ definition, map: await readCampaignMap(definition.mapFile) })));
    const storage = new MemoryStorage();
    storage.setItem(
      "edhb.campaignProgress.v1",
      JSON.stringify({
        unlockedLevelIds: ["campaign-level-01", "campaign-level-02"],
        completedLevelIds: ["campaign-level-01"]
      })
    );
    const controller = new CampaignController(new FakeCampaignClient(levels), new CampaignProgressStore(storage));

    await expect(controller.loadCampaignData()).resolves.toBe("Loaded campaign levels.");

    expect(controller.getViewState()).toMatchObject({
      loaded: true,
      progressLabel: "1/20 complete",
      levels: [
        { id: "campaign-level-01", status: "completed", canStart: true },
        { id: "campaign-level-02", status: "unlocked", canStart: true },
        { id: "campaign-level-03", status: "locked", canStart: false }
      ]
    });
    expect(controller.createGameStateForLevel("missing")).toEqual({ kind: "blocked", notice: "Campaign level is unavailable." });
    expect(controller.createGameStateForLevel("campaign-level-03")).toEqual({ kind: "blocked", notice: "Level 3 is locked." });
    expect(controller.createGameStateForLevel("campaign-level-02")).toMatchObject({ kind: "started" });
    expect(controller.getEditableLevelMap("missing")).toEqual({ kind: "blocked", notice: "Campaign level is unavailable." });
    expect(controller.getEditableLevelMap("campaign-level-03")).toMatchObject({
      kind: "editable",
      levelId: "campaign-level-03",
      label: "Level 3",
      writeAvailable: true
    });
    await expect(controller.saveCampaignLevelMap("campaign-level-03", playableLineMap("draft", "Draft"))).resolves.toMatchObject({
      id: "draft",
      label: "Draft"
    });
    expect(controller.getEditableLevelMap("campaign-level-03")).toMatchObject({
      kind: "editable",
      map: {
        id: "draft",
        label: "Draft"
      }
    });
    expect(controller.getNextUnlockedLevelId({ levelId: "campaign-level-01", levelNumber: 1, levelLabel: "Level 1", totalLevels: 20 })).toBe(
      "campaign-level-02"
    );
    expect(controller.getNextUnlockedLevelId({ levelId: "campaign-level-02", levelNumber: 2, levelLabel: "Level 2", totalLevels: 20 })).toBeNull();

    expect(controller.completeLevel({ levelId: "campaign-level-01", levelNumber: 1, levelLabel: "Level 1", totalLevels: 20 })).toBeNull();
    expect(controller.completeLevel({ levelId: "campaign-level-02", levelNumber: 2, levelLabel: "Level 2", totalLevels: 20 })).toBe(
      "Level 2 complete. Level 3 unlocked."
    );
    expect(controller.getNextUnlockedLevelId({ levelId: "campaign-level-02", levelNumber: 2, levelLabel: "Level 2", totalLevels: 20 })).toBe(
      "campaign-level-03"
    );
    expect(controller.completeLevel({ levelId: "campaign-level-20", levelNumber: 20, levelLabel: "Level 20", totalLevels: 20 })).toBe(
      "Level 20 complete."
    );
  });
});

/** Small storage double with the localStorage methods used by CampaignProgressStore. */
class MemoryStorage {
  private readonly values = new Map<string, string>();

  /** Reads a stored value or null when the key is absent. */
  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  /** Writes a string value under the requested key. */
  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }
}

/** Static campaign client double for controller tests. */
class FakeCampaignClient {
  constructor(private readonly levels: readonly CampaignLevelData[]) {}

  /** Returns injected level data as if it came from static browser assets. */
  async loadCampaignLevels(): Promise<readonly CampaignLevelData[]> {
    return this.levels;
  }

  /** Reports writable local-dev Campaign map support for controller tests. */
  async loadCampaignLevelMapCapabilities(): Promise<boolean> {
    return true;
  }

  /** Returns a saved map response without reaching the real browser API. */
  async requestCampaignLevelMapSave(levelId: string, map: AuthoredMapDefinition): Promise<{ map: AuthoredMapDefinition; level: { id: string; levelNumber: number; label: string; file: string } }> {
    const definition = CAMPAIGN_LEVELS.find((level) => level.id === levelId);

    if (!definition) {
      throw new Error("missing level");
    }

    return {
      map,
      level: {
        id: definition.id,
        levelNumber: definition.levelNumber,
        label: definition.label,
        file: definition.mapFile
      }
    };
  }
}

/** Reads one checked-in campaign map file. */
async function readCampaignMap(file: string): Promise<AuthoredMapDefinition> {
  return validateAuthoredMapDefinition(JSON.parse(await readFile(new URL(`../assets/campaign-levels/${file}`, import.meta.url), "utf8")) as AuthoredMapDefinition);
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

/** Builds a JSON fetch response for campaign client tests. */
function responseJson(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}

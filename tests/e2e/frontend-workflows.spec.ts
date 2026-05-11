/**
 * Browser workflow coverage for EDHB's hybrid Pixi/DOM frontend.
 *
 * These tests intentionally drive the UI the way a player does: DOM buttons and
 * Pixi canvas clicks. Snapshot assertions use the read-only test bridge only to
 * verify that visible actions reached the backend boundary.
 */

import { expect, test } from "@playwright/test";
import {
  buildSelectedBasicTower,
  chooseSquareRadiusTwo,
  clickAction,
  clickTile,
  doubleClickTile,
  findOpenBuildableTile,
  openTestApp,
  pauseOnEnemyOccupiedBuildableTile,
  readState,
  startGame,
} from "./helpers.js";

test("desktop setup hub starts as a simple menu and changes generated/authored maps", async ({ page }) => {
  await openTestApp(page);

  await expect(page.locator("#setup-hub:visible")).toContainText("HexagonsBestagons");
  await expect(page.locator('button[data-action="hub-panel"][data-panel="campaign"]:visible')).toContainText("Campaign");
  await expect(page.locator('button[data-action="hub-panel"][data-panel="settings"]:visible')).toContainText("New Game Settings");
  await expect(page.locator('button[data-action="hub-panel"][data-panel="editor"]:visible')).toContainText("Map Editor");
  await expect(page.locator('button[data-action="section"][data-section="setup"]:visible')).toHaveCount(0);

  await clickAction(page, "hub-panel", { panel: "campaign" });
  await expect(page.locator('button[data-action="campaign-level"]:visible')).toHaveCount(20);
  await expect(page.locator('button[data-action="campaign-level"][data-level-id="campaign-level-01"]:visible')).toBeEnabled();
  await expect(page.locator('button[data-action="campaign-level"][data-level-id="campaign-level-02"]:visible')).toBeDisabled();
  await clickAction(page, "hub-panel", { panel: "menu" });

  await clickAction(page, "hub-panel", { panel: "editor" });
  await expect.poll(async () => (await readState(page)).setup.setupMode).toBe("edit");
  await expect(page.locator("#setup-hub.is-editor:visible")).toBeVisible();
  await expect(page.locator("#stage-host canvas")).toHaveCSS("opacity", "1");
  await expect(page.locator("#stage-host canvas")).toHaveCSS("filter", "none");

  const editorBox = await page.locator("#setup-hub.is-editor").boundingBox();
  const viewport = page.viewportSize();
  expect(editorBox).not.toBeNull();
  expect(viewport).not.toBeNull();
  expect(editorBox!.x).toBeGreaterThan(viewport!.width - 480);

  await clickAction(page, "hub-panel", { panel: "menu" });
  await clickAction(page, "hub-panel", { panel: "authored" });
  await expect.poll(async () => (await readState(page)).setup.setupMode).toBe("authored");
  const firstAuthored = (await readState(page)).setup.selectedAuthoredMap?.label;

  await clickAction(page, "authored-next");
  await expect.poll(async () => (await readState(page)).setup.selectedAuthoredMap?.label).not.toBe(firstAuthored);

  await clickAction(page, "hub-panel", { panel: "menu" });
  await chooseSquareRadiusTwo(page);
  const state = await readState(page);
  const settingsBox = await page.locator(".setup-settings-panel:visible").boundingBox();
  const previewBox = await page.locator(".setup-map-preview-panel:visible").boundingBox();
  const preview = page.locator(".setup-map-preview-panel:visible");

  expect(settingsBox).not.toBeNull();
  expect(previewBox).not.toBeNull();
  expect(previewBox!.x).toBeGreaterThan(settingsBox!.x + settingsBox!.width - 8);
  expect(Math.abs(previewBox!.height - settingsBox!.height)).toBeLessThanOrEqual(2);
  await expect(preview).toContainText("Map Preview");
  await expect(preview.locator(".setup-preview-stats")).toContainText("Square");
  await expect(preview.locator(".setup-preview-stats")).toContainText("2");
  expect(await preview.locator(".setup-preview-tile").count()).toBe(state.snapshot.board.tiles.length);
  expect(state.setup.setupMode).toBe("generated");
  expect(state.snapshot.board.mapSettings).toEqual({ shape: "square", radius: 2 });
});

test("mobile setup uses the stacked main menu and has no setup tab", async ({ page }) => {
  await openTestApp(page, { width: 390, height: 844 });

  await expect(page.locator("#setup-hub:visible")).toContainText("Start Game");
  await expect(page.locator("#setup-hub .setup-menu-button:visible")).toHaveCount(5);
  await expect(page.locator('button[data-action="section"][data-section="setup"]:visible')).toHaveCount(0);

  await clickAction(page, "hub-panel", { panel: "authored" });
  await expect.poll(async () => (await readState(page)).setup.setupMode).toBe("authored");
  await clickAction(page, "authored-next");
  await expect.poll(async () => (await readState(page)).snapshot.board.mapSource.label).not.toBe("");

  await startGame(page);
  await expect(page.locator('button[data-action="section"][data-section="setup"]:visible')).toHaveCount(0);
  await expect(page.locator('#mobile-command-panel button[data-action="setup-mode"]:visible')).toHaveCount(0);
  await clickAction(page, "pause");
  await expect.poll(async () => (await readState(page)).paused).toBe(true);
  await expect(page.locator('button[data-action="pause"]:visible').first()).toHaveAttribute("title", "Resume");
});

test("campaign level select starts an unlocked level with current-level readout", async ({ page }) => {
  await openTestApp(page);

  await clickAction(page, "hub-panel", { panel: "campaign" });
  await expect(page.locator('button[data-action="campaign-level"][data-level-id="campaign-level-01"]:visible')).toBeEnabled();
  await expect(page.locator('button[data-action="campaign-level"][data-level-id="campaign-level-02"]:visible')).toBeDisabled();
  await expect(page.locator('button[data-action="campaign-edit-level"][data-level-id="campaign-level-20"]:visible')).toBeEnabled();

  await clickAction(page, "campaign-edit-level", { levelId: "campaign-level-20" });
  await expect.poll(async () => (await readState(page)).setup.setupMode).toBe("edit");
  await expect.poll(async () => (await readState(page)).setup.editorSourceLabel).toBe("Level 20 Campaign map");
  await expect(page.locator("#setup-hub.is-editor:visible")).toContainText("Level 20 Campaign map");
  await expect(page.locator('button[data-action="save-campaign-map"]:visible')).toBeEnabled();

  await clickAction(page, "editor-tool", { editorTool: "buildable" });
  const editPoint = await page.evaluate(() => {
    const state = window.__EDHB_TEST__!.readState();
    const editorPanel = document.querySelector("#setup-hub.is-editor")?.getBoundingClientRect();
    const candidate = state.snapshot.board.tiles.find((tile) => {
      const point = window.__EDHB_TEST__!.getTileScreenPoint(tile.id);

      return point && tile.id !== state.snapshot.board.entranceTileId && tile.id !== state.snapshot.board.goalTileId && (!editorPanel || point.x < editorPanel.left - 16);
    });

    return candidate ? window.__EDHB_TEST__!.getTileScreenPoint(candidate.id) : null;
  });

  expect(editPoint).not.toBeNull();
  await page.mouse.click(editPoint!.x, editPoint!.y);
  await expect.poll(async () => (await readState(page)).latestNotice).toContain("Buildable toggled");

  await clickAction(page, "hub-panel", { panel: "menu" });
  await clickAction(page, "hub-panel", { panel: "campaign" });

  await clickAction(page, "campaign-level", { levelId: "campaign-level-01" });
  await expect.poll(async () => (await readState(page)).screen).toBe("gameplay");
  await expect.poll(async () => (await readState(page)).snapshot.campaign?.levelId).toBe("campaign-level-01");
  await expect(page.locator("#build-tray:visible")).toContainText("Level 1");
});

test("start, pause, resume, and reset are observable active-run workflows", async ({ page }) => {
  await openTestApp(page);

  await startGame(page);
  await expect.poll(async () => (await readState(page)).snapshot.tick).toBeGreaterThan(0);
  await expect(page.locator("#build-tray button[data-action='start']")).toHaveCount(0);
  await expect(page.locator("#build-tray button[data-action='pause']")).toHaveCount(0);
  await expect(page.locator("#build-tray button[data-action='reset']")).toHaveCount(0);
  await expect(page.locator("#build-tray svg.tower-glyph:visible")).toHaveCount(5);
  await expect(page.locator("#detail-rail button[data-action='setup-mode']:visible")).toHaveCount(0);
  await expect(page.locator('button[data-action="sound"]:visible').first()).toHaveAttribute("title", "Sound");
  await expect(page.locator('button[data-action="speed"][data-speed="1"]:visible').first()).toHaveClass(/is-active/);

  await clickAction(page, "speed", { speed: "4" });
  await expect.poll(async () => (await readState(page)).gameSpeed).toBe(4);
  await expect(page.locator('button[data-action="speed"][data-speed="4"]:visible').first()).toHaveClass(/is-active/);

  await clickAction(page, "speed", { speed: "0.5" });
  await expect.poll(async () => (await readState(page)).gameSpeed).toBe(0.5);

  await clickAction(page, "sound");
  await expect.poll(async () => (await readState(page)).soundMuted).toBe(true);
  await expect(page.locator('button[data-action="sound"]:visible').first()).toHaveAttribute("title", "Muted");

  await clickAction(page, "sound");
  await expect.poll(async () => (await readState(page)).soundMuted).toBe(false);

  await clickAction(page, "pause");
  await expect.poll(async () => (await readState(page)).paused).toBe(true);
  await expect(page.locator(".status-chip:visible").filter({ hasText: "Status" }).first()).toContainText("Paused");
  const pausedTick = (await readState(page)).snapshot.tick;

  await page.waitForTimeout(250);
  expect((await readState(page)).snapshot.tick).toBe(pausedTick);

  await clickAction(page, "pause");
  await expect.poll(async () => (await readState(page)).paused).toBe(false);
  await expect.poll(async () => (await readState(page)).snapshot.tick).toBeGreaterThan(pausedTick);

  await clickAction(page, "reset");
  await expect.poll(async () => (await readState(page)).snapshot.status).toBe("ready");
  await expect.poll(async () => (await readState(page)).screen).toBe("setup");
  await expect(page.locator("#setup-hub:visible")).toContainText("Start Game");
  expect((await readState(page)).paused).toBe(false);
});

test("valid builds work after start, and rejected builds show a visible notice", async ({ page }) => {
  await openTestApp(page);
  await chooseSquareRadiusTwo(page);

  await startGame(page);
  const firstBuildTile = await findOpenBuildableTile(page);
  await buildSelectedBasicTower(page, firstBuildTile, 1);
  const enemyOccupiedTile = await pauseOnEnemyOccupiedBuildableTile(page);

  await clickTile(page, enemyOccupiedTile);
  await page.locator('button[data-action="build"]:visible').filter({ hasText: /Build Basic/ }).first().click();
  await expect.poll(async () => (await readState(page)).snapshot.towers.length).toBe(1);
  await expect(page.getByText(/Build rejected: enemy occupies that tile/i).first()).toBeVisible();

  const builtAfterStart = [firstBuildTile];

  for (const expectedTowerCount of [2, 3, 4]) {
    const tileId = await findOpenBuildableTile(page, builtAfterStart);
    builtAfterStart.push(tileId);
    await buildSelectedBasicTower(page, tileId, expectedTowerCount);
  }
});

test("selected tower controls upgrade, target mode, and sell through the UI", async ({ page }) => {
  await openTestApp(page);
  await startGame(page);

  await buildSelectedBasicTower(page, "-1,0", 1);
  await clickTile(page, "-1,0");
  await clickAction(page, "section", { section: "build" });
  await clickAction(page, "upgrade");
  await expect.poll(async () => (await readState(page)).snapshot.towers[0]?.level).toBe(2);

  await clickAction(page, "section", { section: "target" });
  await expect(page.locator('button[data-action="target-mode"][data-target-mode="enemyTypePriority"]')).toHaveCount(0);
  await clickAction(page, "target-mode", { targetMode: "weakest" });
  await expect.poll(async () => (await readState(page)).snapshot.towers[0]?.targeting?.mode).toBe("weakest");

  await clickAction(page, "section", { section: "build" });
  await clickAction(page, "sell");
  await expect.poll(async () => (await readState(page)).snapshot.towers.length).toBe(0);
});

test("buildable walls auto-build on double-click and convert through the UI", async ({ page }) => {
  await openTestApp(page);
  await startGame(page);
  const tileId = await findOpenBuildableTile(page);

  await doubleClickTile(page, tileId);
  await expect.poll(async () => (await readState(page)).snapshot.towers[0]?.towerType).toBe("wall");
  await expect(page.locator(".tower-card:visible").filter({ hasText: /^Wall/ })).toBeVisible();
  await clickTile(page, tileId);
  await clickAction(page, "section", { section: "build" });
  await expect(page.locator('button[data-action="convert-wall"][data-target-tower-type="basic"]:visible')).toContainText("Basic -7");

  await clickAction(page, "convert-wall", { targetTowerType: "basic" });
  await expect.poll(async () => (await readState(page)).snapshot.towers[0]?.towerType).toBe("basic");
  await expect.poll(async () => (await readState(page)).snapshot.money).toBe(90);
});

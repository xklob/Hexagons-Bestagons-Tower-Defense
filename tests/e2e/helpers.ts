/**
 * Playwright helpers for EDHB browser workflow tests.
 *
 * Tests click real DOM buttons and canvas coordinates. The read-only bridge is
 * used only to observe snapshots and translate tile ids to screen positions.
 */

import { expect, type Page } from "@playwright/test";
import type { FrontendGameAppTestState } from "../../src/frontend/gameApp.js";

export type BrowserTestState = FrontendGameAppTestState;

export async function openTestApp(page: Page, viewport = { width: 1440, height: 900 }): Promise<void> {
  await page.setViewportSize(viewport);
  await page.goto("/?edhbTest=1");
  await page.waitForFunction(() => window.__EDHB_TEST__ !== undefined);
  await expect.poll(async () => (await readState(page)).setup.authoredCatalogCount).toBeGreaterThan(0);
}

export async function readState(page: Page): Promise<BrowserTestState> {
  return page.evaluate(() => window.__EDHB_TEST__!.readState());
}

export async function clickAction(page: Page, action: string, data: Record<string, string> = {}): Promise<void> {
  let selector = `button[data-action="${action}"]:visible`;

  for (const [key, value] of Object.entries(data)) {
    selector += `[data-${toKebabCase(key)}="${value}"]`;
  }

  await page.locator(selector).first().click();
}

/** Opens the generated-map settings panel from the main setup menu when needed. */
export async function openSettingsPanel(page: Page): Promise<void> {
  if ((await page.locator('button[data-action="shape"][data-shape="square"]:visible').count()) === 0) {
    await clickAction(page, "hub-panel", { panel: "settings" });
  }
}

/** Starts gameplay from whatever setup-hub panel currently exposes Start Game. */
export async function startGame(page: Page): Promise<void> {
  await clickAction(page, "start");
  await expect.poll(async () => (await readState(page)).snapshot.status).toBe("running");
  await expect.poll(async () => (await readState(page)).screen).toBe("gameplay");
}

export async function clickTile(page: Page, tileId: string): Promise<void> {
  const point = await page.evaluate((id) => window.__EDHB_TEST__!.getTileScreenPoint(id), tileId);

  expect(point, `tile ${tileId} should have a screen point`).not.toBeNull();
  await page.mouse.click(point!.x, point!.y);
  await expect.poll(async () => (await readState(page)).selectedTileId).toBe(tileId);
}

export async function doubleClickTile(page: Page, tileId: string): Promise<void> {
  const point = await page.evaluate((id) => window.__EDHB_TEST__!.getTileScreenPoint(id), tileId);

  expect(point, `tile ${tileId} should have a screen point`).not.toBeNull();
  await page.mouse.dblclick(point!.x, point!.y);
}

export async function chooseSquareRadiusTwo(page: Page): Promise<void> {
  await openSettingsPanel(page);
  await clickAction(page, "shape", { shape: "square" });
  await expect.poll(async () => (await readState(page)).snapshot.board.mapSettings?.shape).toBe("square");

  for (let i = 0; i < 6; i += 1) {
    const state = await readState(page);

    if (state.snapshot.board.mapSettings?.radius === 2) {
      return;
    }

    await clickAction(page, "radius-minus");
  }

  await expect.poll(async () => (await readState(page)).snapshot.board.mapSettings?.radius).toBe(2);
}

export async function buildSelectedBasicTower(page: Page, tileId: string, expectedTowerCount: number): Promise<void> {
  await clickTile(page, tileId);
  await clickAction(page, "section", { section: "build" });
  await page.locator('button[data-action="build"]:visible').filter({ hasText: /Build Basic/ }).first().click();
  await expect.poll(async () => (await readState(page)).snapshot.towers.length).toBe(expectedTowerCount);
}

export async function findOpenBuildableTile(page: Page, excludedTileIds: readonly string[] = []): Promise<string> {
  const state = await readState(page);
  const occupiedTileIds = new Set([
    ...excludedTileIds,
    ...state.snapshot.towers.map((tower) => tower.tileId),
    ...state.snapshot.enemies.filter((enemy) => !enemy.dead && !enemy.reachedGoal).map((enemy) => enemy.currentTileId)
  ]);
  const candidates = state.snapshot.board.tiles.filter((tile) => tile.buildable && !tile.blocked && !occupiedTileIds.has(tile.id));
  const nonPathCandidate = candidates.find((tile) => !state.snapshot.board.currentPath.includes(tile.id));
  const candidate = nonPathCandidate ?? candidates[0];

  if (!candidate) {
    throw new Error("No open buildable tile was available in the current browser snapshot.");
  }

  return candidate.id;
}

export async function findEnemyOccupiedBuildableTile(page: Page): Promise<string> {
  const state = await readState(page);
  const tilesById = new Map(state.snapshot.board.tiles.map((tile) => [tile.id, tile]));
  const enemy = state.snapshot.enemies.find((candidate) => {
    const tile = tilesById.get(candidate.currentTileId);

    return !candidate.dead && !candidate.reachedGoal && tile?.buildable === true && tile.blocked === false;
  });

  if (!enemy) {
    throw new Error("No enemy-occupied buildable tile was available in the current browser snapshot.");
  }

  return enemy.currentTileId;
}

/** Pauses the running UI on a buildable tile currently occupied by an active enemy. */
export async function pauseOnEnemyOccupiedBuildableTile(page: Page): Promise<string> {
  const deadline = Date.now() + 5000;

  while (Date.now() < deadline) {
    const tileId = await pauseAtNextEnemyOccupiedBuildableTile(page, deadline - Date.now());

    if (tileId) {
      await expect.poll(async () => (await readState(page)).paused).toBe(true);

      if (await enemyStillOccupiesTile(page, tileId)) {
        return tileId;
      }

      await clickAction(page, "pause");
      await expect.poll(async () => (await readState(page)).paused).toBe(false);
    }

    await page.waitForTimeout(50);
  }

  throw new Error("No enemy-occupied buildable tile was available in the current browser snapshot.");
}

/** Polls in the browser so the short enemy-on-buildable-tile window is paused immediately. */
async function pauseAtNextEnemyOccupiedBuildableTile(page: Page, timeoutMs: number): Promise<string | null> {
  return page.evaluate(
    async (timeout) =>
      new Promise<string | null>((resolve) => {
        const deadline = performance.now() + timeout;
        const timer = window.setInterval(() => {
          const state = window.__EDHB_TEST__!.readState();
          const tilesById = new Map(state.snapshot.board.tiles.map((tile) => [tile.id, tile]));
          const enemy = state.snapshot.enemies.find((candidate) => {
            const tile = tilesById.get(candidate.currentTileId);

            return !candidate.dead && !candidate.reachedGoal && tile?.buildable === true && tile.blocked === false;
          });

          if (enemy) {
            document.querySelector<HTMLButtonElement>('button[data-action="pause"]')?.click();
            window.clearInterval(timer);
            resolve(enemy.currentTileId);
            return;
          }

          if (performance.now() >= deadline) {
            window.clearInterval(timer);
            resolve(null);
          }
        }, 16);
      }),
    Math.max(0, timeoutMs)
  );
}

async function enemyStillOccupiesTile(page: Page, tileId: string): Promise<boolean> {
  const state = await readState(page);

  return state.snapshot.enemies.some((enemy) => !enemy.dead && !enemy.reachedGoal && enemy.currentTileId === tileId);
}

export async function waitForEnemyOccupiedBuildableTile(page: Page): Promise<string> {
  await expect.poll(async () => {
    try {
      return await findEnemyOccupiedBuildableTile(page);
    } catch {
      return "";
    }
  }).not.toBe("");

  return findEnemyOccupiedBuildableTile(page);
}

export function toKebabCase(value: string): string {
  return value.replace(/[A-Z]/g, (match) => `-${match.toLowerCase()}`);
}

/**
 * Pure command-shell copy and stat formatting helpers.
 *
 * These functions convert backend snapshot values and frontend editor ids into
 * short player-facing labels. They do not own gameplay rules, DOM nodes, or
 * Pixi objects, so Vitest can cover them without a browser.
 */

import type {
  BoardTileSnapshot,
  MapShape,
  RunSnapshot,
  SimulationNotice,
  TowerCatalogEntrySnapshot,
  TowerTargetMode,
  WaveCompositionEntrySnapshot
} from "../index.js";
import { NOTICE_TEXT } from "./constants.js";
import type { EditorTool } from "./types.js";

/** Compact label/value row used by tower stat panels. */
export type StatRow = [string, string];

/** Builds the stat rows shown for the currently selected tower type. */
export function buildTowerStatRows(tower: TowerCatalogEntrySnapshot, boardTileRadius: number): StatRow[] {
  const rows: StatRow[] = [
    ["Cost", tower.cost.toString()],
    ["Range", formatTowerRange(tower.attackKind, tower.range, boardTileRadius)]
  ];

  if (tower.attackKind === "wall") {
    return [
      ["Cost", tower.cost.toString()],
      ["Role", "Blocker"],
      ["Can Afford", tower.canAfford ? "yes" : "no"]
    ];
  }

  if (tower.damage !== null) {
    rows.push(["Damage", tower.damage.toString()]);
  }

  rows.push(["Fire Rate", formatFireRate(tower.fireRate)]);

  if (tower.attackKind === "bullet") {
    rows.push(
      ["Speed", formatOptionalBoardSpeed(tower.projectileSpeed, boardTileRadius)],
      ["Radius", formatOptionalBoardDistance(tower.projectileRadius, boardTileRadius)],
      ["Max Age", `${tower.projectileMaxAge ?? "-"}s`]
    );
  }

  if (tower.attackKind === "laser") {
    rows.push(["Beam", formatOptionalBoardDistance(tower.beamWidth, boardTileRadius)]);
  }

  if (tower.attackKind === "missile") {
    rows.push(
      ["Speed", formatOptionalBoardSpeed(tower.projectileSpeed, boardTileRadius)],
      ["Turn", formatOptionalTurnRate(tower.projectileTurnRate)],
      ["Splash", formatOptionalBoardDistance(tower.splashRadius, boardTileRadius)],
      ["Max Age", `${tower.projectileMaxAge ?? "-"}s`]
    );
  }

  if (tower.attackKind === "boost") {
    rows.push(["Boost", formatBoostMultiplier(tower.fireRateMultiplier)]);
  }

  rows.push(["Can Afford", tower.canAfford ? "yes" : "no"]);

  return rows;
}

/** Builds stat rows for a placed tower selected on the board. */
export function buildPlacedTowerStatRows(tower: RunSnapshot["towers"][number], compact: boolean, boardTileRadius: number): StatRow[] {
  const preview = tower.nextUpgradePreview;

  if (tower.attackKind === "wall") {
    return [
      ["Role", "Blocker"],
      ["Refund", `+${tower.sellRefund}`],
      ["Convert", tower.conversionOptions.length > 0 ? "Ready" : "-"]
    ];
  }

  const rows: StatRow[] = [
    ["Range", formatPlacedTowerRange(tower, preview, compact, boardTileRadius)],
    ["Fire Rate", formatFireRateUpgrade(tower.effectiveFireRate, preview?.effectiveFireRate, compact)],
    ["Refund", `+${tower.sellRefund}`]
  ];

  if (tower.damage !== null) {
    rows.push(["Damage", formatUpgradeNumber(tower.damage, preview?.damage ?? undefined, compact)]);
  }

  if (tower.effectiveFireRate !== tower.fireRate && tower.fireRate > 0) {
    rows.push(["Base Rate", formatFireRateUpgrade(tower.fireRate, preview?.fireRate, compact)]);
  }

  if (tower.attackKind === "bullet") {
    rows.push(
      ["Speed", formatOptionalBoardSpeed(tower.projectileSpeed, boardTileRadius)],
      ["Radius", formatOptionalBoardDistance(tower.projectileRadius, boardTileRadius)],
      ["Max Age", `${tower.projectileMaxAge ?? "-"}s`]
    );
  }

  if (tower.attackKind === "laser") {
    rows.push(["Beam", formatOptionalBoardDistance(tower.beamWidth, boardTileRadius)]);
  }

  if (tower.attackKind === "missile") {
    rows.push(
      ["Speed", formatOptionalBoardSpeed(tower.projectileSpeed, boardTileRadius)],
      ["Turn", formatOptionalTurnRate(tower.projectileTurnRate)],
      ["Splash", formatOptionalBoardDistance(tower.splashRadius, boardTileRadius)],
      ["Max Age", `${tower.projectileMaxAge ?? "-"}s`]
    );
  }

  if (tower.attackKind === "boost") {
    rows.push(["Boost", formatBoostUpgrade(tower.fireRateMultiplier, preview?.fireRateMultiplier ?? undefined, compact)]);
  }

  return rows;
}

/** Shortens stat labels that otherwise crowd compact stat cells. */
export function formatCompactStatLabel(label: string): string {
  if (label === "Damage") {
    return "Dmg";
  }

  if (label === "Fire Rate") {
    return "Rate";
  }

  if (label === "Base Rate") {
    return "Base";
  }

  if (label === "Radius") {
    return "Rad";
  }

  if (label === "Max Age") {
    return "Age";
  }

  if (label === "Can Afford") {
    return "Afford";
  }

  return label;
}

/** Formats shots-per-second values for command-shell stat rows. */
export function formatFireRate(fireRate: number): string {
  return fireRate > 0 ? `${formatStatNumber(fireRate)}/s` : "support";
}

/** Converts backend world distance into display units where one hex diameter is 10. */
export function formatBoardDistance(value: number, boardTileRadius: number): string {
  const hexDiameter = Math.max(boardTileRadius * 2, 1);

  return formatStatNumber((value / hexDiameter) * 10);
}

/** Formats an optional backend distance value in board-relative display units. */
export function formatOptionalBoardDistance(value: number | null | undefined, boardTileRadius: number): string {
  return value === null || value === undefined ? "-" : formatBoardDistance(value, boardTileRadius);
}

/** Formats an optional per-second backend speed in board-relative display units. */
export function formatOptionalBoardSpeed(value: number | null | undefined, boardTileRadius: number): string {
  return value === null || value === undefined ? "-" : `${formatBoardDistance(value, boardTileRadius)}/s`;
}

/** Formats finite tower ranges while naming board-wide laser coverage plainly. */
function formatTowerRange(attackKind: TowerCatalogEntrySnapshot["attackKind"], range: number, boardTileRadius: number): string {
  return attackKind === "laser" ? "Board" : formatBoardDistance(range, boardTileRadius);
}

/** Formats selected tower range rows without suggesting laser upgrades extend targeting. */
function formatPlacedTowerRange(
  tower: RunSnapshot["towers"][number],
  preview: RunSnapshot["towers"][number]["nextUpgradePreview"],
  compact: boolean,
  boardTileRadius: number
): string {
  return tower.attackKind === "laser" ? "Board" : formatDistanceUpgrade(tower.range, preview?.range, compact, boardTileRadius);
}

/** Formats an optional missile turn rate from radians into degrees per second. */
export function formatOptionalTurnRate(value: number | null | undefined): string {
  return value === null || value === undefined ? "-" : `${Math.round((value * 180) / Math.PI)} deg/s`;
}

/** Formats a numeric stat with its next upgrade value when a preview exists. */
export function formatUpgradeNumber(current: number, next: number | undefined, compact: boolean): string {
  if (next === undefined || next === current) {
    return formatStatNumber(current);
  }

  const separator = compact ? ">" : " > ";

  return `${formatStatNumber(current)}${separator}${formatStatNumber(next)}`;
}

/** Formats a board-distance stat with its next upgrade value in display units. */
export function formatDistanceUpgrade(current: number, next: number | undefined, compact: boolean, boardTileRadius: number): string {
  if (next === undefined || next === current) {
    return formatBoardDistance(current, boardTileRadius);
  }

  const separator = compact ? ">" : " > ";

  return `${formatBoardDistance(current, boardTileRadius)}${separator}${formatBoardDistance(next, boardTileRadius)}`;
}

/** Formats current and next shots-per-second values without duplicating backend upgrade math. */
export function formatFireRateUpgrade(current: number, next: number | undefined, compact: boolean): string {
  if (next === undefined || next === current) {
    return formatFireRate(current);
  }

  const separator = compact ? ">" : " > ";

  if (current <= 0 && next <= 0) {
    return "support";
  }

  return `${formatStatNumber(current)}${separator}${formatStatNumber(next)}/s`;
}

/** Formats a boost multiplier as the percentage gain players expect to read. */
export function formatBoostMultiplier(multiplier: number | null): string {
  return multiplier === null ? "-" : `+${Math.round((multiplier - 1) * 100)}%`;
}

/** Formats a support-aura multiplier with its next upgraded value when available. */
export function formatBoostUpgrade(current: number | null, next: number | undefined, compact: boolean): string {
  if (current === null) {
    return "-";
  }

  if (next === undefined || next === current) {
    return formatBoostMultiplier(current);
  }

  const separator = compact ? ">" : " > ";

  return `${formatBoostMultiplier(current)}${separator}${formatBoostMultiplier(next)}`;
}

/** Keeps fractional stat values compact without hiding meaningful decimals. */
export function formatStatNumber(value: number): string {
  return Number.isInteger(value) ? value.toString() : value.toFixed(2).replace(/\.?0+$/, "");
}

/** Converts one selected tile into short command-shell state copy. */
export function formatTileState(tile: BoardTileSnapshot): string {
  if (tile.blocked) {
    return "Blocked by tower";
  }

  if (!tile.buildable) {
    return "Not buildable";
  }

  return "Buildable";
}

/** Formats a tower type id into compact title case for the command shell. */
export function formatTowerType(towerType: string): string {
  return formatTitleCaseId(towerType);
}

/** Formats an enemy type id into compact title case for wave composition readouts. */
export function formatEnemyType(enemyType: string): string {
  return formatTitleCaseId(enemyType);
}

/** Formats a tower target mode into compact command-shell copy. */
export function formatTargetMode(mode: TowerTargetMode): string {
  if (mode === "farthestAlongPath") {
    return "Goal";
  }

  if (mode === "earliestAlongPath") {
    return "Spawn";
  }

  if (mode === "nearestToTower") {
    return "Near";
  }

  if (mode === "farthestFromTower") {
    return "Far";
  }

  return formatTitleCaseId(mode);
}

/** Summarizes enemy counts for one wave without exposing spawn-group details in the command shell. */
export function formatWaveComposition(composition: readonly WaveCompositionEntrySnapshot[]): string {
  if (composition.length === 0) {
    return "None";
  }

  return composition.map((entry) => `${formatEnemyType(entry.enemyType)} x${entry.enemyCount}`).join(" + ");
}

/** Converts a kebab-case or plain content id into compact title case. */
function formatTitleCaseId(contentId: string): string {
  return contentId
    .split("-")
    .filter(Boolean)
    .map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`)
    .join(" ");
}

/** Formats a generated-map shape id into compact command-shell copy. */
export function formatMapShape(shape: MapShape): string {
  if (shape === "hexagon") {
    return "Hexagon";
  }

  return shape.charAt(0).toUpperCase() + shape.slice(1);
}

/** Summarizes the current setup source for the setup panel subheading. */
export function formatSetupSummary(currentSnapshot: RunSnapshot, setupValidationMessage: string | null): string {
  if (setupValidationMessage) {
    return setupValidationMessage;
  }

  return currentSnapshot.board.mapSource.label;
}

/** Formats one editor tool id as compact button and panel copy. */
export function formatEditorTool(tool: EditorTool): string {
  if (tool === "add") {
    return "Add tile";
  }

  if (tool === "erase") {
    return "Erase tile";
  }

  if (tool === "entrance") {
    return "Set entrance";
  }

  if (tool === "goal") {
    return "Set goal";
  }

  return "Toggle buildable";
}

/** Turns thrown validation or JSON errors into concise frontend notices. */
export function formatSetupError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** Converts machine-readable simulation feedback into command-shell copy. */
export function formatNotice(notice: SimulationNotice): string {
  const targetSuffix = notice.tileId ? ` (${notice.tileId})` : notice.towerId ? ` (${notice.towerId})` : "";
  return `${NOTICE_TEXT[notice.code]}${targetSuffix}`;
}

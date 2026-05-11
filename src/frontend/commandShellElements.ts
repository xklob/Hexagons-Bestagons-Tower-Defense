/**
 * DOM construction helpers for the hybrid command shell.
 *
 * These functions keep `CommandShell` focused on routing and lifecycle while
 * this module owns the static element shapes, labels, and data attributes.
 */

import type { MapShape, RegularTowerTypeId, TowerTargetMode, TowerTypeId } from "../index.js";
import { GAME_SPEED_MULTIPLIERS, isGameSpeedMultiplier, type GameSpeedMultiplier } from "./gameSpeed.js";
import { createTowerGlyph } from "./towerGlyph.js";
import type {
  CommandShellSection,
  CommandShellStat,
  CommandShellTargetModeRow,
  CommandShellTowerCard,
  CommandShellViewModel,
  EditorTool,
  SetupMode
} from "./types.js";

export const COMMAND_SHELL_SECTIONS: CommandShellSection[] = ["build", "target", "intel"];
const SETUP_MODES: SetupMode[] = ["generated", "authored", "edit"];
export const MAP_SHAPES: MapShape[] = ["spiral", "hexagon", "square"];
export const EDITOR_TOOLS: EditorTool[] = ["add", "erase", "entrance", "goal", "buildable"];

/** Creates the app brand mark. */
export function createBrandLockup(): HTMLElement {
  return element("div", "brand-lockup", [
    element("span", "rail-marker"),
    element("div", "", [createText("strong", "HexagonsBestagons")])
  ]);
}

/** Creates desktop or mobile section tabs. */
export function createSectionTabs(activeSection: CommandShellSection, className: string): HTMLElement {
  const nav = element(
    "nav",
    className,
    COMMAND_SHELL_SECTIONS.map((section) =>
      createButton(`tab${section === activeSection ? " is-active" : ""}`, labelSection(section), "section", true, false, { section })
    )
  );

  nav.setAttribute("aria-label", "Command sections");
  return nav;
}

/** Creates the selected tile or tower section. */
export function createSelectedSection(viewModel: CommandShellViewModel): HTMLElement {
  return element("section", "rail-section selected-summary", [
    createHeading(viewModel.selected.eyebrow, viewModel.selected.kind === "tower" ? "Tower" : "Tile"),
    element("div", "selected-title", [createText("h1", viewModel.selected.title), createText("span", viewModel.selected.meta)]),
    createStatsGrid(viewModel.selected.stats),
    element("div", "action-section", viewModel.selected.actions.map((action) => createActionButton(action)))
  ]);
}

/** Creates target-mode controls for the selected attacking tower. */
export function createTargetSection(viewModel: CommandShellViewModel): HTMLElement {
  if (viewModel.targetModes.length === 0) {
    return element("section", "rail-section", [
      createHeading("Target Mode", "No Tower"),
      createPlaceholder("Select an attacking tower to choose how it picks enemies.")
    ]);
  }

  return element("section", "rail-section", [
    createHeading("Target Mode", viewModel.targetModes.find((row) => row.selected)?.label ?? "None"),
    createTargetModeGrid(viewModel.targetModes)
  ]);
}

/** Creates a visible notice strip for command feedback and rejected actions. */
export function createNoticeStrip(viewModel: CommandShellViewModel, compact = false): HTMLElement {
  return element(compact ? "div" : "section", compact ? "notice-strip is-compact" : "rail-section notice-strip", [
    createHeading("Notice", viewModel.status.runStatus),
    createText("p", viewModel.status.notice)
  ]);
}

export function createStatsGrid(stats: readonly CommandShellStat[]): HTMLElement {
  return element("dl", "stat-grid", stats.map((stat) => element("div", "", [createText("dt", stat.label), createText("dd", stat.value)])));
}

export function createTargetModeGrid(rows: readonly CommandShellTargetModeRow[]): HTMLElement {
  return element(
    "div",
    "segmented-control target-mode-grid",
    rows.map((row) => createButton(row.selected ? "is-active" : "", row.label, "target-mode", row.enabled, false, { targetMode: row.mode }))
  );
}

export function createTowerCard(tower: CommandShellTowerCard, className: string): HTMLElement {
  const classes = `${className}${tower.selected ? " is-selected" : ""}${tower.canAfford ? "" : " is-disabled"}`;

  return createButton(classes, tower.label, "tower", true, false, { towerType: tower.towerType }, [
    createTowerGlyph(tower),
    createText("strong", tower.label),
    createText("em", tower.cost)
  ]);
}

/** Creates the top-rail segmented speed selector. */
export function createSpeedControl(activeSpeed: GameSpeedMultiplier): HTMLElement {
  const group = element(
    "div",
    "speed-control",
    GAME_SPEED_MULTIPLIERS.map((speed) => {
      const button = createButton(speed === activeSpeed ? "is-active" : "", `${speed}x`, "speed", true, false, { speed: String(speed) });

      button.setAttribute("aria-pressed", String(speed === activeSpeed));
      return button;
    })
  );

  group.setAttribute("aria-label", "Game speed");
  group.setAttribute("role", "group");
  return group;
}

export function createStatusGrid(viewModel: CommandShellViewModel): HTMLElement {
  const stats: CommandShellStat[] = [
    { label: "Status", value: viewModel.status.runStatus },
    ...(viewModel.status.campaignLevel ? [{ label: "Level", value: viewModel.status.campaignLevel }] : []),
    { label: "Wave", value: viewModel.status.wave },
    { label: "Progress", value: viewModel.status.waveProgress },
    { label: "Next", value: viewModel.status.nextWave },
    { label: "Notice", value: viewModel.status.notice }
  ];

  return createStatsGrid(stats);
}

/** Creates the current wave and notice inspection section. */
export function createIntelSection(viewModel: CommandShellViewModel): HTMLElement {
  return element("section", "rail-section", [
    createHeading("Intel", viewModel.status.wave),
    createStatusGrid(viewModel)
  ]);
}

export function createMobileHeader(eyebrow: string, title: string, meta: string): HTMLElement {
  return element("div", "mobile-panel-header", [
    element("div", "", [createText("span", eyebrow), createText("strong", title)]),
    createText("em", meta)
  ]);
}

export function createResource(label: string, value: string): HTMLElement {
  return element("span", "", [document.createTextNode(`${label} `), createText("strong", value)]);
}

export function createStatusChip(label: string, value: string): HTMLElement {
  return element("span", "status-chip", [document.createTextNode(`${label} `), createText("strong", value)]);
}

export function createActionButton(action: { id: string; label: string; enabled: boolean; variant: string; targetTowerType?: RegularTowerTypeId }): HTMLElement {
  const className = action.variant === "danger" ? "danger-action" : action.variant === "primary" ? "primary-action" : "secondary-action";
  const data = action.targetTowerType ? { targetTowerType: action.targetTowerType } : {};

  return createButton(className, action.label, action.id, action.enabled, false, data);
}

export function createIconButton(label: string, action: string, iconClass: string, enabled: boolean, active = false): HTMLElement {
  const button = createButton(`top-action-button${active ? " is-active" : ""}`, label, action, enabled, false, {}, [
    element("span", `button-icon ${iconClass}`),
    createText("strong", label)
  ]);

  button.setAttribute("aria-label", label);
  button.title = label;
  return button;
}

export function createButton(
  className: string,
  label: string,
  action: string,
  enabled = true,
  active = false,
  data: Record<string, string> = {},
  children: Node[] = []
): HTMLButtonElement {
  const button = element("button", className, children.length > 0 ? children : [document.createTextNode(label)]) as HTMLButtonElement;
  button.type = "button";
  button.dataset.action = action;
  button.disabled = !enabled;

  if (active) {
    button.classList.add("is-active");
  }

  for (const [key, value] of Object.entries(data)) {
    button.dataset[key] = value;
  }

  return button;
}

export function parseSection(value: string | undefined): CommandShellSection | null {
  return COMMAND_SHELL_SECTIONS.includes(value as CommandShellSection) ? (value as CommandShellSection) : null;
}

export function parseSetupMode(value: string | undefined): SetupMode | null {
  return SETUP_MODES.includes(value as SetupMode) ? (value as SetupMode) : null;
}

export function parseMapShape(value: string | undefined): MapShape | null {
  return MAP_SHAPES.includes(value as MapShape) ? (value as MapShape) : null;
}

export function parseEditorTool(value: string | undefined): EditorTool | null {
  return EDITOR_TOOLS.includes(value as EditorTool) ? (value as EditorTool) : null;
}

export function parseTowerType(value: string | undefined): TowerTypeId | null {
  return value === "basic" || value === "laser" || value === "missile" || value === "boost" || value === "wall" ? value : null;
}

export function parseGameSpeed(value: string | undefined): GameSpeedMultiplier | null {
  const speed = Number(value);

  return isGameSpeedMultiplier(speed) ? speed : null;
}

export function parseRegularTowerType(value: string | undefined): RegularTowerTypeId | null {
  const towerType = parseTowerType(value);

  return towerType && towerType !== "wall" ? towerType : null;
}

export function parseTargetMode(value: string | undefined): TowerTargetMode | null {
  const modes: TowerTargetMode[] = [
    "farthestAlongPath",
    "earliestAlongPath",
    "nearestToTower",
    "farthestFromTower",
    "weakest",
    "strongest"
  ];

  return modes.includes(value as TowerTargetMode) ? (value as TowerTargetMode) : null;
}

export function createPlaceholder(text: string): HTMLElement {
  return createText("p", text, "placeholder-copy");
}

function createHeading(label: string, value: string): HTMLElement {
  return element("div", "section-heading", [createText("span", label), createText("strong", value)]);
}

export function element(tagName: string, className = "", children: Node[] = []): HTMLElement {
  const node = document.createElement(tagName);

  if (className) {
    node.className = className;
  }

  node.replaceChildren(...children);
  return node;
}

export function createText(tagName: string, text: string, className = ""): HTMLElement {
  const node = element(tagName, className);
  node.textContent = text;
  return node;
}

function labelSection(section: CommandShellSection): string {
  return section.charAt(0).toUpperCase() + section.slice(1);
}

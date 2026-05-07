/**
 * DOM construction helpers for the hybrid command shell.
 *
 * These functions keep `CommandShell` focused on routing and lifecycle while
 * this module owns the static element shapes, labels, and data attributes.
 */

import type { EnemyTypeId, MapShape, TowerTargetMode, TowerTypeId } from "../index.js";
import type {
  CommandShellPriorityRow,
  CommandShellSection,
  CommandShellStat,
  CommandShellTargetModeRow,
  CommandShellTowerCard,
  CommandShellViewModel,
  EditorTool,
  SetupMode
} from "./types.js";

export const COMMAND_SHELL_SECTIONS: CommandShellSection[] = ["setup", "build", "tower", "target", "intel", "upgrades", "walls"];
export const SETUP_MODES: SetupMode[] = ["generated", "authored", "edit"];
export const MAP_SHAPES: MapShape[] = ["spiral", "hexagon", "square"];
export const EDITOR_TOOLS: EditorTool[] = ["add", "erase", "entrance", "goal", "buildable"];

/** Creates the app brand mark. */
export function createBrandLockup(): HTMLElement {
  return element("div", "brand-lockup", [
    element("span", "rail-marker"),
    element("div", "", [createText("strong", "EDHB Command Shell"), createText("span", "Sector 04")])
  ]);
}

/** Creates desktop or mobile section tabs. */
export function createSectionTabs(activeSection: CommandShellSection, className: string): HTMLElement {
  return element(
    "nav",
    className,
    COMMAND_SHELL_SECTIONS.map((section) =>
      createButton(`tab${section === activeSection ? " is-active" : ""}`, labelSection(section), "section", true, false, { section })
    )
  );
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

/** Creates target mode and priority controls. */
export function createTargetSection(viewModel: CommandShellViewModel): HTMLElement {
  return element("section", "rail-section", [
    createHeading("Target Mode", viewModel.targetModes.find((row) => row.selected)?.label ?? "None"),
    createTargetModeGrid(viewModel.targetModes),
    createPriorityList(viewModel.priorityRows),
    createPriorityStepRow()
  ]);
}

/** Creates a visible notice strip for command feedback and rejected actions. */
export function createNoticeStrip(viewModel: CommandShellViewModel, compact = false): HTMLElement {
  return element(compact ? "div" : "section", compact ? "notice-strip is-compact" : "rail-section notice-strip", [
    createHeading("Notice", viewModel.status.runStatus),
    createText("p", viewModel.status.notice)
  ]);
}

/** Creates setup controls for desktop or mobile surfaces. */
export function createSetupSection(viewModel: CommandShellViewModel, compact = false): HTMLElement {
  const setup = viewModel.setup;
  const disabled = !setup.unlocked;

  return element("section", compact ? "mobile-setup-block" : "rail-section setup-preview", [
    createHeading("Setup", setup.activeMode),
    createText("p", setup.validationMessage ?? setup.summary, "setup-summary"),
    element(
      "div",
      "segmented-control",
      SETUP_MODES.map((mode) =>
        createButton(setup.activeMode === mode ? "is-active" : "", labelSetupMode(mode), "setup-mode", !disabled, false, { setupMode: mode })
      )
    ),
    element("div", "setup-grid", [
      createText("span", "Shape"),
      createText("strong", setup.shapeLabel),
      createText("span", "Radius"),
      createText("strong", setup.radiusLabel),
      createText("span", "Authored"),
      createText("strong", setup.authoredLabel),
      createText("span", "Source"),
      createText("strong", setup.authoredSourceLabel)
    ]),
    element("div", "setup-action-row", [
      ...MAP_SHAPES.map((shape) => createButton("secondary-action", labelShape(shape), "shape", !disabled, false, { shape })),
      createButton("secondary-action", "- Radius", "radius-minus", !disabled),
      createButton("secondary-action", "+ Radius", "radius-plus", !disabled),
      createButton("secondary-action", "Prev Map", "authored-prev", !disabled),
      createButton("secondary-action", "Next Map", "authored-next", !disabled)
    ]),
    element(
      "div",
      "setup-action-row editor-row",
      EDITOR_TOOLS.map((tool) =>
        createButton(setup.activeEditorTool === tool ? "secondary-action is-active" : "secondary-action", labelEditorTool(tool), "editor-tool", !disabled, false, {
          editorTool: tool
        })
      )
    ),
    element("div", "setup-action-row", [
      createButton("secondary-action", "Copy JSON", "copy-json", !disabled),
      createButton("secondary-action", "Import JSON", "import-json", !disabled),
      createButton("secondary-action", "Save Project", "save-map", !disabled && setup.projectWriteAvailable),
      createButton("danger-action", "Delete", "delete-map", !disabled && setup.projectWriteAvailable)
    ])
  ]);
}

/** Creates restrained placeholders for future command sections. */
export function createFutureSection(viewModel: CommandShellViewModel, compact = false): HTMLElement {
  const text =
    viewModel.selected.kind === "tower"
      ? "Future upgrades, sidegrades, arsenal, and wall actions will attach to these command sections."
      : "Select a tower to inspect upgrade, target, intel, and wall command placeholders.";

  return element("section", compact ? "future-block" : "rail-section future-block", [createHeading("Future Tabs", "Planned"), createPlaceholder(text)]);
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

export function createPriorityList(rows: readonly CommandShellPriorityRow[]): HTMLElement {
  return element(
    "div",
    "priority-list",
    rows.map((row) =>
      createButton(`priority-row${row.selected ? " is-selected" : ""}`, row.label, "priority", row.enabled, false, { enemyType: row.enemyType }, [
        createText("span", row.rank.toString()),
        createText("strong", row.label),
        createText("em", row.selected ? "Selected" : "Move")
      ])
    )
  );
}

export function createPriorityStepRow(): HTMLElement {
  return element("div", "priority-step-row", [
    createButton("secondary-action", "Move Up", "priority-up"),
    createButton("secondary-action", "Move Down", "priority-down")
  ]);
}

export function createTowerCard(tower: CommandShellTowerCard, className: string): HTMLElement {
  const classes = `${className}${tower.selected ? " is-selected" : ""}${tower.canAfford ? "" : " is-disabled"}`;

  return createButton(classes, tower.label, "tower", true, false, { towerType: tower.towerType }, [
    element("span", `tower-glyph ${tower.towerType}`),
    createText("strong", tower.label),
    createText("em", tower.cost)
  ]);
}

export function createStatusGrid(viewModel: CommandShellViewModel): HTMLElement {
  return createStatsGrid([
    { label: "Status", value: viewModel.status.runStatus },
    { label: "Wave", value: viewModel.status.wave },
    { label: "Progress", value: viewModel.status.waveProgress },
    { label: "Next", value: viewModel.status.nextWave },
    { label: "Notice", value: viewModel.status.notice }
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

export function createActionButton(action: { id: string; label: string; enabled: boolean; variant: string }): HTMLElement {
  const className = action.variant === "danger" ? "danger-action" : action.variant === "primary" ? "primary-action" : "secondary-action";
  return createButton(className, action.label, action.id, action.enabled);
}

export function createIconButton(label: string, action: string, iconClass: string, enabled: boolean, active = false): HTMLElement {
  return createButton(`tray-button${active ? " is-active" : ""}`, label, action, enabled, false, {}, [
    element("span", `button-icon ${iconClass}`),
    createText("strong", label)
  ]);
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
  return value === "basic" || value === "laser" || value === "missile" || value === "boost" ? value : null;
}

export function parseEnemyType(value: string | undefined): EnemyTypeId | null {
  return value === "drone" || value === "fast" || value === "shielded" || value === "support" || value === "boss" ? value : null;
}

export function parseTargetMode(value: string | undefined): TowerTargetMode | null {
  const modes: TowerTargetMode[] = [
    "farthestAlongPath",
    "earliestAlongPath",
    "nearestToTower",
    "farthestFromTower",
    "weakest",
    "strongest",
    "enemyTypePriority"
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

function labelSetupMode(mode: SetupMode): string {
  if (mode === "edit") {
    return "Editor";
  }

  return mode.charAt(0).toUpperCase() + mode.slice(1);
}

function labelShape(shape: MapShape): string {
  return shape.charAt(0).toUpperCase() + shape.slice(1);
}

function labelEditorTool(tool: EditorTool): string {
  if (tool === "add") {
    return "Add";
  }
  if (tool === "erase") {
    return "Erase";
  }
  if (tool === "entrance") {
    return "Entrance";
  }
  if (tool === "goal") {
    return "Goal";
  }

  return "Buildable";
}

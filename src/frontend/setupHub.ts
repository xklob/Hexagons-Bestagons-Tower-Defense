/**
 * Main-menu setup hub for EDHB's browser frontend.
 *
 * `SetupHub` owns the DOM shown before gameplay starts: the simple centered
 * main menu, generated-map settings with a snapshot-backed map preview,
 * authored-map selection, editor entry, and setup utility actions. It routes
 * button intent back to `FrontendGameApp` and never creates gameplay commands
 * or mutates backend state directly.
 */

import type { BoardSnapshot, BoardTileSnapshot, Vec2 } from "../index.js";
import { buildCommandShellViewModel } from "./commandShellState.js";
import {
  EDITOR_TOOLS,
  MAP_SHAPES,
  createButton,
  createText,
  element,
  parseEditorTool,
  parseMapShape,
  parseSetupMode
} from "./commandShellElements.js";
import type { CommandShellRenderState, CommandShellViewModel, Renderer, SetupHubCallbacks } from "./types.js";

/** Secondary menu panels available from the simple first-screen menu. */
type SetupHubPanel = "menu" | "settings" | "authored" | "editor";

/** Renders the pre-run menu and setup panels outside the gameplay command shell. */
export class SetupHub implements Renderer<CommandShellRenderState> {
  private activePanel: SetupHubPanel = "menu";
  private latestState: CommandShellRenderState | null = null;
  private readonly handleClickBound = (event: MouseEvent) => this.handleClick(event);

  /** Creates the setup hub inside the existing root overlay element. */
  constructor(
    private readonly root: HTMLElement,
    private readonly callbacks: SetupHubCallbacks
  ) {
    this.root.addEventListener("click", this.handleClickBound);
  }

  /** Redraws the setup hub from the same snapshot-derived state as the command shell. */
  render(state: CommandShellRenderState): void {
    this.latestState = state;
    const viewModel = buildCommandShellViewModel(state);

    this.root.className = `setup-hub is-${this.activePanel}`;
    this.root.replaceChildren(this.createPanel(viewModel, state.snapshot.board));
  }

  /** Returns the hub to its first-screen menu before the next render. */
  showMenu(): void {
    this.activePanel = "menu";

    if (this.latestState) {
      this.render(this.latestState);
    }
  }

  /** Removes the delegated click listener. */
  destroy(): void {
    this.root.removeEventListener("click", this.handleClickBound);
  }

  isEditorPanelActive(): boolean {
    return this.activePanel === "editor";
  }

  /** Routes hub button clicks to local panel state or setup callbacks. */
  private handleClick(event: MouseEvent): void {
    const button = (event.target as Element | null)?.closest<HTMLButtonElement>("button[data-action]");

    if (!button || button.disabled) {
      return;
    }

    const action = button.dataset.action;

    if (action === "hub-panel") {
      this.openPanel(parseSetupHubPanel(button.dataset.panel));
      return;
    }

    if (action === "start") {
      this.callbacks.startRun();
      return;
    }

    if (action === "setup-mode") {
      const mode = parseSetupMode(button.dataset.setupMode);

      if (mode) {
        this.callbacks.chooseSetupMode(mode);
      }

      return;
    }

    if (action === "shape") {
      const shape = parseMapShape(button.dataset.shape);

      if (shape) {
        this.callbacks.chooseMapShape(shape);
      }

      return;
    }

    if (action === "radius-minus" || action === "radius-plus") {
      this.callbacks.changeSetupRadius(action === "radius-minus" ? -1 : 1);
      return;
    }

    if (action === "authored-prev" || action === "authored-next") {
      this.callbacks.cycleAuthoredMap(action === "authored-prev" ? -1 : 1);
      return;
    }

    if (action === "editor-tool") {
      const tool = parseEditorTool(button.dataset.editorTool);

      if (tool) {
        this.callbacks.chooseEditorTool(tool);
      }

      return;
    }

    this.handleUtilityAction(action);
  }

  /** Routes JSON and local project-map utility buttons. */
  private handleUtilityAction(action: string | undefined): void {
    if (action === "copy-json") {
      this.callbacks.copyCurrentMapJson();
      return;
    }

    if (action === "import-json") {
      this.callbacks.importMapJson();
      return;
    }

    if (action === "save-map") {
      this.callbacks.saveCurrentMapToProject();
      return;
    }

    if (action === "delete-map") {
      this.callbacks.deleteSelectedProjectMap();
    }
  }

  /** Changes the visible panel and switches setup mode when the panel implies one. */
  private openPanel(panel: SetupHubPanel | null): void {
    if (!panel) {
      return;
    }

    this.activePanel = panel;

    if (panel === "settings") {
      this.callbacks.chooseSetupMode("generated");
      return;
    }

    if (panel === "authored") {
      this.callbacks.chooseSetupMode("authored");
      return;
    }

    if (panel === "editor") {
      this.callbacks.chooseSetupMode("edit");
      return;
    }

    if (this.latestState) {
      this.render(this.latestState);
    }

    this.callbacks.refreshSetupLayout();
  }

  /** Creates the active menu or secondary setup panel. */
  private createPanel(viewModel: CommandShellViewModel, board: BoardSnapshot): HTMLElement {
    if (this.activePanel === "settings") {
      return this.createSettingsPanel(viewModel, board);
    }

    if (this.activePanel === "authored") {
      return this.createAuthoredPanel(viewModel);
    }

    if (this.activePanel === "editor") {
      return this.createEditorPanel(viewModel);
    }

    return this.createMainMenu(viewModel);
  }

  /** Creates the approved centered first-screen menu. */
  private createMainMenu(viewModel: CommandShellViewModel): HTMLElement {
    return element("div", "setup-menu-shell", [
      element("div", "setup-menu", [
        createText("h1", "HexagonsBestagons"),
        createText("p", "Tactical hex defense simulator", "setup-menu-subtitle"),
        element("div", "setup-menu-actions", [
          createMenuButton("Start Game", "start", "icon-play"),
          createMenuButton("New Game Settings", "hub-panel", "icon-settings", { panel: "settings" }),
          createMenuButton("Map Editor", "hub-panel", "icon-editor", { panel: "editor" }),
          createMenuButton("Authored Maps", "hub-panel", "icon-map", { panel: "authored" })
        ]),
        createText("p", viewModel.setup.validationMessage ?? viewModel.status.notice, "setup-menu-notice")
      ])
    ]);
  }

  /** Creates generated-map settings behind the main-menu settings button. */
  private createSettingsPanel(viewModel: CommandShellViewModel, board: BoardSnapshot): HTMLElement {
    return element("div", "setup-menu-shell setup-settings-shell", [
      element("section", "setup-panel setup-settings-panel", [
        createText("h1", "New Game Settings"),
        createText("p", "Choose the generated map used by Start Game.", "setup-menu-subtitle"),
        createText("span", "Generated map", "setup-panel-kicker"),
        element(
          "div",
          "segmented-control setup-panel-shapes",
          MAP_SHAPES.map((shape) =>
            createButton(viewModel.setup.shapeLabel.toLowerCase() === shape ? "is-active" : "", labelShape(shape), "shape", viewModel.setup.unlocked, false, {
              shape
            })
          )
        ),
        element("div", "setup-radius-control", [
          createButton("secondary-action", "- Radius", "radius-minus", viewModel.setup.unlocked),
          element("div", "setup-radius-value", [createText("span", "Radius"), createText("strong", viewModel.setup.radiusLabel)]),
          createButton("secondary-action", "+ Radius", "radius-plus", viewModel.setup.unlocked)
        ]),
        this.createPanelFooter("Start Game")
      ]),
      this.createGeneratedMapPreviewPanel(viewModel, board)
    ]);
  }

  /** Creates a same-sized preview card from the latest generated board snapshot. */
  private createGeneratedMapPreviewPanel(viewModel: CommandShellViewModel, board: BoardSnapshot): HTMLElement {
    const settings = board.mapSettings;

    return element("section", "setup-panel setup-map-preview-panel", [
      createText("span", "Live preview", "setup-panel-kicker"),
      createText("h1", "Map Preview"),
      createText("p", "Updates as generated settings change.", "setup-menu-subtitle"),
      element("div", "setup-map-preview-frame", [createMapPreviewSvg(board)]),
      createPreviewLegend(),
      element("div", "setup-preview-stats", [
        createPreviewStat("Shape", settings ? labelShape(settings.shape) : board.mapSource.label),
        createPreviewStat("Radius", settings?.radius.toString() ?? "-"),
        createPreviewStat("Tiles", board.tiles.length.toString()),
        createPreviewStat("Path", board.currentPath.length.toString())
      ])
    ]);
  }

  /** Creates authored-map selection and project/session JSON utilities. */
  private createAuthoredPanel(viewModel: CommandShellViewModel): HTMLElement {
    const setup = viewModel.setup;

    return this.createSecondaryPanel("Authored Maps", "Browse project maps or import a session map before starting.", [
      element("div", "setup-map-summary", [
        createText("span", "Selected map"),
        createText("strong", setup.authoredLabel),
        createText("span", "Source"),
        createText("strong", setup.authoredSourceLabel)
      ]),
      element("div", "setup-action-row", [
        createButton("secondary-action", "Prev Map", "authored-prev", setup.unlocked),
        createButton("secondary-action", "Next Map", "authored-next", setup.unlocked)
      ]),
      this.createJsonUtilityGrid(setup.projectWriteAvailable, setup.unlocked),
      this.createPanelFooter("Start Game")
    ]);
  }

  /** Creates the editor entry panel while keeping the Pixi board available for clicks. */
  private createEditorPanel(viewModel: CommandShellViewModel): HTMLElement {
    const setup = viewModel.setup;

    return this.createSecondaryPanel("Map Editor", "Choose a tool, then click the board preview to edit the map.", [
      element(
        "div",
        "segmented-control setup-editor-tools",
        EDITOR_TOOLS.map((tool) =>
          createButton(setup.activeEditorTool === tool ? "is-active" : "", labelEditorTool(tool), "editor-tool", setup.unlocked, false, { editorTool: tool })
        )
      ),
      this.createJsonUtilityGrid(setup.projectWriteAvailable, setup.unlocked),
      this.createPanelFooter("Start Edited Map")
    ]);
  }

  /** Wraps secondary content in the same centered panel shell. */
  private createSecondaryPanel(title: string, description: string, children: Node[]): HTMLElement {
    return element("div", "setup-menu-shell", [
      element("section", "setup-panel", [
        createText("h1", title),
        createText("p", description, "setup-menu-subtitle"),
        ...children
      ])
    ]);
  }

  /** Creates utility actions shared by authored-map and editor panels. */
  private createJsonUtilityGrid(projectWriteAvailable: boolean, unlocked: boolean): HTMLElement {
    return element("div", "setup-utility-grid", [
      createButton("secondary-action", "Copy JSON", "copy-json", unlocked),
      createButton("secondary-action", "Import JSON", "import-json", unlocked),
      createButton("secondary-action", "Save Project", "save-map", unlocked && projectWriteAvailable),
      createButton("danger-action", "Delete", "delete-map", unlocked && projectWriteAvailable)
    ]);
  }

  /** Creates consistent secondary-panel footer actions. */
  private createPanelFooter(startLabel: string): HTMLElement {
    return element("div", "setup-panel-footer", [
      createButton("secondary-action", "Back", "hub-panel", true, false, { panel: "menu" }),
      createButton("primary-action", startLabel, "start")
    ]);
  }
}

/** Creates one of the large rectangular first-screen menu buttons. */
function createMenuButton(label: string, action: string, iconClass: string, data: Record<string, string> = {}): HTMLButtonElement {
  return createButton("setup-menu-button", label, action, true, false, data, [
    element("span", `setup-menu-icon ${iconClass}`),
    createText("strong", label)
  ]);
}

/** Creates the SVG mini-map shown beside generated-map settings. */
function createMapPreviewSvg(board: BoardSnapshot): SVGSVGElement {
  const svg = createSvgElement<SVGSVGElement>("svg", "setup-map-preview-svg");
  svg.setAttribute("viewBox", "0 0 320 240");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", `${board.mapSource.label} generated map preview`);
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");

  if (board.tiles.length === 0) {
    const emptyText = createSvgElement<SVGTextElement>("text", "setup-preview-empty");
    emptyText.setAttribute("x", "160");
    emptyText.setAttribute("y", "124");
    emptyText.setAttribute("text-anchor", "middle");
    emptyText.textContent = "No map tiles";
    svg.append(emptyText);
    return svg;
  }

  const bounds = getPreviewBounds(board.tiles, board.tileRadius);
  const scale = getPreviewScale(bounds);
  const pathTileIds = new Set(board.currentPath);
  const tilesById = new Map(board.tiles.map((tile) => [tile.id, tile]));
  const routePoints = board.currentPath.flatMap((tileId) => {
    const tile = tilesById.get(tileId);

    return tile ? [formatPreviewPoint(toPreviewPoint(tile.center, bounds, scale))] : [];
  });

  if (routePoints.length > 1) {
    const route = createSvgElement<SVGPolylineElement>("polyline", "setup-preview-route");
    route.setAttribute("points", routePoints.join(" "));
    svg.append(route);
  }

  for (const tile of [...board.tiles].sort(comparePreviewTiles)) {
    const center = toPreviewPoint(tile.center, bounds, scale);
    const polygon = createSvgElement<SVGPolygonElement>("polygon", getPreviewTileClass(tile, board, pathTileIds));
    polygon.setAttribute("points", hexPolygonPoints(center, Math.max(4, board.tileRadius * scale * 0.84)));
    polygon.setAttribute("data-tile-id", tile.id);
    svg.append(polygon);
  }

  return svg;
}

/** Computes the board bounds including one tile radius of breathing room. */
function getPreviewBounds(tiles: readonly BoardTileSnapshot[], tileRadius: number): { minX: number; minY: number; width: number; height: number } {
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;

  for (const tile of tiles) {
    minX = Math.min(minX, tile.center.x - tileRadius);
    minY = Math.min(minY, tile.center.y - tileRadius);
    maxX = Math.max(maxX, tile.center.x + tileRadius);
    maxY = Math.max(maxY, tile.center.y + tileRadius);
  }

  return {
    minX,
    minY,
    width: Math.max(1, maxX - minX),
    height: Math.max(1, maxY - minY)
  };
}

/** Returns a scale that fits the full board inside the preview view box. */
function getPreviewScale(bounds: { width: number; height: number }): number {
  const horizontalScale = 276 / bounds.width;
  const verticalScale = 196 / bounds.height;

  return Math.min(horizontalScale, verticalScale);
}

/** Converts a world-space tile center to SVG preview coordinates. */
function toPreviewPoint(point: Vec2, bounds: { minX: number; minY: number; width: number; height: number }, scale: number): Vec2 {
  const renderedWidth = bounds.width * scale;
  const renderedHeight = bounds.height * scale;

  return {
    x: (320 - renderedWidth) / 2 + (point.x - bounds.minX) * scale,
    y: (240 - renderedHeight) / 2 + (point.y - bounds.minY) * scale
  };
}

/** Sorts tiles so upper rows draw first and later rows can overlap cleanly. */
function comparePreviewTiles(a: BoardTileSnapshot, b: BoardTileSnapshot): number {
  return a.center.y - b.center.y || a.center.x - b.center.x;
}

/** Builds semantic CSS classes for one preview tile. */
function getPreviewTileClass(tile: BoardTileSnapshot, board: BoardSnapshot, pathTileIds: ReadonlySet<string>): string {
  const classes = ["setup-preview-tile"];

  if (pathTileIds.has(tile.id)) {
    classes.push("is-path");
  }

  if (!tile.buildable) {
    classes.push("is-fixed");
  }

  if (tile.blocked) {
    classes.push("is-blocked");
  }

  if (tile.id === board.entranceTileId) {
    classes.push("is-entrance");
  }

  if (tile.id === board.goalTileId) {
    classes.push("is-goal");
  }

  return classes.join(" ");
}

/** Formats one SVG point with stable, compact decimals. */
function formatPreviewPoint(point: Vec2): string {
  return `${point.x.toFixed(2)},${point.y.toFixed(2)}`;
}

/** Returns six pointy-top hex vertices in the SVG point-list format. */
function hexPolygonPoints(center: Vec2, radius: number): string {
  const points: string[] = [];

  for (let side = 0; side < 6; side += 1) {
    const angle = (Math.PI / 180) * (60 * side - 30);
    points.push(formatPreviewPoint({ x: center.x + radius * Math.cos(angle), y: center.y + radius * Math.sin(angle) }));
  }

  return points.join(" ");
}

/** Creates a namespaced SVG element with optional classes. */
function createSvgElement<TElement extends SVGElement>(tagName: string, className = ""): TElement {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tagName) as TElement;

  if (className) {
    node.setAttribute("class", className);
  }

  return node;
}

/** Creates the small legend explaining preview colors. */
function createPreviewLegend(): HTMLElement {
  return element("div", "setup-preview-legend", [
    createPreviewLegendItem("Path", "is-path"),
    createPreviewLegendItem("Buildable", "is-buildable"),
    createPreviewLegendItem("Entrance", "is-entrance"),
    createPreviewLegendItem("Goal", "is-goal")
  ]);
}

/** Creates one color-key row for the map preview legend. */
function createPreviewLegendItem(label: string, className: string): HTMLElement {
  return element("span", "setup-preview-legend-item", [element("i", className), document.createTextNode(label)]);
}

/** Creates one compact map-preview metadata cell. */
function createPreviewStat(label: string, value: string): HTMLElement {
  return element("div", "", [createText("span", label), createText("strong", value)]);
}

/** Parses a setup-hub panel id from delegated button metadata. */
function parseSetupHubPanel(value: string | undefined): SetupHubPanel | null {
  return value === "menu" || value === "settings" || value === "authored" || value === "editor" ? value : null;
}

/** Formats generated map shape labels. */
function labelShape(shape: string): string {
  return shape.charAt(0).toUpperCase() + shape.slice(1);
}

/** Formats editor tool labels for compact buttons. */
function labelEditorTool(tool: string): string {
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

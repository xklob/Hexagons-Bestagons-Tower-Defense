# Add custom-authored maps with editor and JSON sharing

This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds.

This plan follows `PLANS.md` in the repository root. Save this file at `plans/12-custom-authored-maps.md`.

## Purpose / Big Picture

GitHub issue #12 asks for developers to create custom maps of whatever shape and size they like, then play those maps in EDHB. After this change, contributors can choose between generated maps and authored maps before a run starts, edit a hex map directly in the Pixi setup screen, export that authored map as JSON, import pasted JSON back into the current browser session, and start the normal tower-defense run on the authored layout.

This work matters because map topology becomes contributor-authored game content instead of only deterministic generated shapes. A contributor can prove it working by running tests that validate authored map definitions, opening the Pixi starter, editing a map, copying JSON, importing it as a session catalog entry, selecting it, starting the run, building towers, and watching enemies follow the authored entrance-to-goal path.

## Progress

- [x] (2026-05-04T04:50Z) Created this ExecPlan after reviewing GitHub issue #12, current generated map implementation, frontend setup flow, control documents, and the user's scope choices.
- [x] (2026-05-04T04:52Z) Captured baseline screenshots and video before changing frontend-visible code.
- [x] (2026-05-04T05:03Z) Added authored map types, validation, board creation, defaults, exports, and tests.
- [x] (2026-05-04T05:03Z) Updated game state and snapshots so generated and authored boards share a source descriptor.
- [x] (2026-05-04T05:05Z) Added Pixi setup support for generated maps, built-in/session authored catalog maps, editing tools, JSON copy, and JSON import.
- [x] (2026-05-04T05:07Z) Updated root control documents to match the new current capability and roadmap shift.
- [x] (2026-05-04T05:11Z) Ran validation, captured after screenshots and video, compared before/after evidence, fixed a mobile editor overlap, reran validation, and recorded outcomes.

## Surprises & Discoveries

- Observation: The issue is intentionally broad and has no comments that narrow the implementation.
  Evidence: `gh issue view 12 --repo xklob/EDHB` reports title `[feat] add custom-authored maps` and body `We should add the ability for developers to create custom maps of whatever shape and size they like, and have them be playable in the game.`

- Observation: The current product already supports generated square, hexagon, and spiral maps through public map settings, but there is no authored map definition format.
  Evidence: `src/backend/game/mapGeneration.ts` owns `MapGenerationSettings`, `createGeneratedBoard`, and generated shape validation; `PRODUCT.md` says there is no saved map format or map editor.

- Observation: The current board model treats every present unblocked tile as walkable, while `buildable` only controls whether a tower can be placed there.
  Evidence: `src/backend/simulation/pathing.ts` returns walkable when a tile exists and has no `blockedByTowerId`; `BoardTile` in `src/backend/game/types.ts` has `buildable` but no separate walkable flag.

- Observation: The first compact editor layout put readout labels too close to the JSON buttons.
  Evidence: The first `after-implementation-3.png` mobile capture showed `Tiles`, `Route`, `Start`, and `Goal` crowding the bottom of the edit panel; the edit panel now omits those extra readouts on compact editor controls.

- Observation: JSON import works through the browser prompt, but agent-browser's initiating mouse command timed out while the prompt was pending.
  Evidence: `agent-browser dialog accept` supplied a valid `Imported Demo` JSON map, and the resulting smoke screenshot showed the imported session map selected with `Tiles 5` and `Route 5`.

## Decision Log

- Decision: Include the editor, catalog selector, and JSON import/export in issue #12 instead of limiting v1 to backend APIs.
  Rationale: The user chose "Editor plus catalog" after the planning pass explicitly called out that a browser editor is larger than the original small backend/content interpretation.
  Date/Author: 2026-05-04 / Codex.

- Decision: Keep v1 authored map topology as present walkable tiles plus missing wall tiles, with optional non-buildable present tiles.
  Rationale: This matches the existing board and BFS pathfinding model without introducing terrain costs, path-only roles, or per-tile movement semantics.
  Date/Author: 2026-05-04 / Codex.

- Decision: Bound authored maps to 5 through 250 tiles for v1 validation.
  Rationale: The issue says "whatever shape and size", but unbounded map sizes would create avoidable pathfinding, rendering, and mobile layout risk in the current prototype.
  Date/Author: 2026-05-04 / Codex.

- Decision: Use clipboard export and pasted JSON import rather than a visible DOM text panel.
  Rationale: EDHB's current visible browser UI is intentionally Pixi-only, and a DOM textarea overlay would cut across the canvas-first direction. Native browser dialogs are acceptable as utility affordances for text transfer.
  Date/Author: 2026-05-04 / Codex.

- Decision: Imported and edited maps join an in-memory session catalog until reload.
  Rationale: The user wanted export/import JSON, not localStorage or durable save slots. Session-only catalog state keeps v1 reversible and avoids schema migration concerns.
  Date/Author: 2026-05-04 / Codex.

## Outcomes & Retrospective

Implemented and validated. EDHB now supports bounded custom-authored maps through public TypeScript APIs, built-in authored maps, map-source snapshots, a Pixi setup catalog, a pre-run map editor, and clipboard/prompt JSON sharing for session imports. The existing generated-map default still works, authored maps run through the same `RunController`, pathing, tower placement, waves, and snapshot flow, and root control documents describe the new current capability and remaining limitations.

## Context and Orientation

EDHB is a TypeScript prototype for a 2D hex tower-defense game. The backend simulation is authoritative. External callers enqueue public commands through `RunController.enqueueCommand`, advance time with `RunController.tick`, and inspect copy-safe state through `RunController.getSnapshot`. The Pixi frontend in `src/frontend/main.ts` renders `RunSnapshot` values and sends public commands; it must not mutate `GameState` directly.

Generated map support already exists. `src/backend/game/mapGeneration.ts` turns `MapGenerationSettings` into `BoardState`. `src/backend/game/createDefaultGameState.ts` creates a `GameState` from generated settings and computes the initial route with `findPath`. `src/backend/simulation/pathing.ts` runs breadth-first search over present axial hex tiles. Missing tiles are walls. Present tiles with no tower are walkable. A present tile's `buildable` flag controls tower placement, not enemy movement.

The current Pixi setup flow starts in an unlocked pre-run state. `src/frontend/main.ts` stores `setupSettings`, rebuilds a preview `RunController(createGameState(setupSettings))` when generated map shape or radius changes, locks settings on Start, and resets to the locked map after the run begins. The new authored map workflow must plug into that pre-run setup phase and preserve the same command/snapshot boundary after Start.

Root control documents are in scope. `PRODUCT.md` must change because authored maps, editor tools, and JSON import/export become current behavior. `ROADMAP.md` must change because map editor and saved map format language moves partly out of future opportunities. `ARCHITECTURE.md` must change because map creation gains an authored-map path and a map-source descriptor. `README.md` must change because the public API and browser workflow expand. `DESIGN.md` should only change if the implementation establishes durable new component or layout guidance beyond the current canvas HUD quality bar. `CODESTYLE.md` should not change unless new project-wide code style rules are introduced.

Code files must follow `CODESTYLE.md`: TypeScript ESM imports, explicit public boundary types, file headers before imports, comments for every named function and method, and inline comments for non-obvious math, validation, state transitions, and simulation rules. Tests should prefer public `RunController` behavior when possible.

## Plan of Work

First, capture baseline visual evidence before frontend-visible edits. Start the unchanged app with `npm run dev -- --host 127.0.0.1`, use `agent-browser skills get core`, and save screenshots under `plans/12-custom-authored-maps/screenshots/` plus a workflow video under `plans/12-custom-authored-maps/videos/`. Capture desktop, narrow desktop or tablet, and mobile setup states, plus a short workflow video of current generated-map setup and Start.

Next, add authored map support in backend game code. Define public `AuthoredMapDefinition` and `AuthoredMapTileDefinition` types in `src/backend/game/types.ts`. An authored map definition has a stable `id`, a human-readable `label`, an `entrance` coordinate, a `goal` coordinate, and a list of tile definitions. Each tile definition has integer `q` and `r` coordinates and may set `buildable` to false. If `buildable` is omitted, the tile is buildable unless it is the entrance or goal.

Add a public map source descriptor that snapshots can expose without pretending authored maps have generated settings. Use a discriminated shape such as `BoardMapSource = { kind: "generated"; label: string; settings: MapGenerationSettings } | { kind: "authored"; id: string; label: string }`. Extend `BoardState` and `BoardSnapshot` with `mapSource`. Keep `mapSettings` temporarily where existing generated map UI needs it, or replace snapshot consumers in the same pass. The final public snapshot must let callers tell whether the board came from generated settings or an authored definition.

Create authored-map validation and board construction near current map generation. It can live in `src/backend/game/mapGeneration.ts` if the file stays readable, or in a new adjacent `src/backend/game/authoredMaps.ts` if separating the authoring path keeps ownership clearer. Export `MIN_AUTHORED_MAP_TILES = 5`, `MAX_AUTHORED_MAP_TILES = 250`, `DEFAULT_AUTHORED_MAPS`, `validateAuthoredMapDefinition`, `createAuthoredBoard`, and `createGameStateFromAuthoredMap` through `src/index.ts`. Validation must reject duplicate coordinates, non-integer coordinates, too few or too many tiles, missing entrance or goal, equal entrance and goal, empty labels or ids for catalog maps, duplicate built-in ids, and maps with no valid entrance-to-goal path. Validation errors should be clear `RangeError` or `Error` messages before a run starts.

Update `src/backend/game/createDefaultGameState.ts` so generated creation remains the default and authored creation uses the same state initialization path after receiving a board. Avoid duplicating player, wave, and entity initialization. A helper such as `createGameStateFromBoard(board: BoardState): GameState` can centralize path computation and state construction if that keeps generated and authored paths identical.

Then update frontend setup. Replace the single generated settings state with a setup map source state that can represent generated settings, a selected authored catalog map, or an edited draft map. Add built-in authored maps from `DEFAULT_AUTHORED_MAPS`, session maps imported from JSON, and a current editor draft. Add Pixi setup controls for `Generated`, `Authored`, and `Edit` modes. Preserve the existing generated shape/radius controls in Generated mode.

In Authored mode, show a small catalog selector with built-in and session maps. The selector should display the chosen map label, tile count, route length, entrance, and goal. Starting a run should create `RunController(createGameStateFromAuthoredMap(selectedDefinition))`.

In Edit mode, add core editor tools: add tile, erase tile, set entrance, set goal, and toggle buildable. Board clicks in edit mode should apply the selected editor tool instead of selecting a tile for tower building. Add-tile must support clicking empty neighboring grid positions. Use axial coordinate math to convert a screen point to the nearest axial hex coordinate, then create a tile at that coordinate. Erase should reject removing entrance or goal unless the tool first moves those endpoints. Set entrance and set goal should create the tile if needed and mark endpoints non-buildable. Toggle buildable should never make entrance or goal buildable. Each edit should rebuild a preview authored board when valid, or keep a clear frontend validation notice when invalid.

For JSON I/O, add Pixi buttons `Copy JSON` and `Import JSON` in setup. `Copy JSON` serializes the current edited map or selected authored map with stable key order and writes it to `navigator.clipboard.writeText` when available. If clipboard write fails, use `window.prompt` with the JSON text so the user can copy manually. `Import JSON` uses `window.prompt` to ask for pasted JSON, parses and validates it through the public authored map validation, adds it to the session catalog, selects it, and updates the preview. Invalid JSON or invalid maps should not replace the current setup state; they should update the frontend notice.

Update rendering only as much as needed for authored editing. Continue drawing board cells, routes, endpoint colors, and non-buildable/blocked states from snapshots where possible. In editor mode, draw a hover or selected-tool preview for the nearest hex when the pointer is over the board. Keep all visible controls inside Pixi; utility browser prompts are allowed only for JSON transfer.

Update tests. Add authored map tests in `tests/simulation.test.ts` or a new `tests/authoredMaps.test.ts`. Cover valid authored board creation, duplicate coordinate rejection, bounds rejection, missing endpoint rejection, endpoint non-buildability, no-path rejection, snapshot source exposure, deterministic JSON-friendly definitions, and public `RunController` playability on an authored map. Update existing generated map expectations to pass after adding map source fields.

Update docs after behavior is implemented. `README.md` should show the new public authored-map API and mention browser editor/import/export. `PRODUCT.md` should list custom-authored maps, the current editor tools, and session JSON import/export as current capability while still saying there is no durable storage or production content editor. `ROADMAP.md` should remove or narrow the old blanket "map editor" and "saved maps" future language, leaving durable persistence, richer terrain, and production content pipelines as future work. `ARCHITECTURE.md` should describe generated and authored board creation paths, map source snapshots, and the frontend setup/editor boundary.

## Concrete Steps

From `/home/caleb/EDHB`, create the plan-local artifact directories:

    mkdir -p plans/12-custom-authored-maps/screenshots plans/12-custom-authored-maps/videos

Load the browser workflow:

    agent-browser skills get core

Start the app for baseline capture:

    npm run dev -- --host 127.0.0.1

Capture before artifacts:

    plans/12-custom-authored-maps/screenshots/before-implementation-1.png
    plans/12-custom-authored-maps/screenshots/before-implementation-2.png
    plans/12-custom-authored-maps/screenshots/before-implementation-3.png
    plans/12-custom-authored-maps/videos/before-implementation-1.webm

After code and doc edits, run:

    npm run typecheck
    npm test
    npm run build
    npm run build:frontend
    npm run validate

Final validation passed:

    npm run validate
    # typecheck passed
    # 3 test files passed, 56 tests passed
    # package build passed
    # frontend build passed

Capture after artifacts at the same viewport classes and include editor/import/catalog states:

    plans/12-custom-authored-maps/screenshots/after-implementation-1.png
    plans/12-custom-authored-maps/screenshots/after-implementation-2.png
    plans/12-custom-authored-maps/screenshots/after-implementation-3.png
    plans/12-custom-authored-maps/screenshots/after-implementation-4.png
    plans/12-custom-authored-maps/videos/after-implementation-1.webm

## Validation and Acceptance

Backend acceptance: authored map tests pass. A valid authored definition creates a board with the requested present tiles, non-buildable endpoints, a valid path, and a snapshot `board.mapSource.kind` of `authored`. Invalid JSON-shaped data and invalid topology fail before a run starts with clear errors. The default `new RunController()` still starts from the generated spiral map.

Simulation acceptance: a `RunController` created from an authored map can start the existing wave sequence, spawn enemies on the authored path, build towers on buildable authored tiles, reject no-path tower placements, reroute active enemies after valid builds and sells, and expose deterministic snapshots for the same initial state and commands.

Frontend acceptance: the Pixi starter opens with setup controls that can switch between generated, authored catalog, and edit modes. Generated map behavior still works. Built-in authored maps and imported session maps can be selected and started. Edit mode can add tiles, erase tiles, set entrance, set goal, toggle buildable, copy JSON, import valid JSON, reject invalid JSON without losing the current map, and start a run on the edited/imported map.

Visual acceptance: before and after screenshots/videos exist under the plan artifact directory. Compare them directly. The after UI must pass the `DESIGN.md` quality bar across desktop, narrow desktop/tablet, and mobile: no text overlap, no clipped controls, readable disabled states, intentional button alignment, consistent spacing, and board-first composition. Fix visible regressions before calling the plan complete.

Documentation acceptance: `README.md`, `PRODUCT.md`, `ROADMAP.md`, and `ARCHITECTURE.md` match the implemented behavior. They must not claim localStorage persistence, deployed map sharing, terrain weights, multiple entrances, multiple goals, or a final production content editor.

## Idempotence and Recovery

Backend map construction and validation must be pure and deterministic. Re-validating the same authored definition should produce the same accepted shape or the same error. Tests and build commands are safe to repeat.

If editor changes produce an invalid draft, the frontend should keep the last valid preview visible when practical and show a notice explaining what must be fixed. Invalid import must leave the current setup state untouched. If clipboard access fails, the copy action should fall back to a prompt containing the JSON.

If browser automation fails, keep backend validation and frontend build passing, record the limitation in `Surprises & Discoveries`, and use the Vite HTTP smoke check as a fallback only after attempting the required `agent-browser` workflow.

## Artifacts and Notes

GitHub issue #12 source:

    https://github.com/xklob/EDHB/issues/12
    Title: [feat] add custom-authored maps
    Body: We should add the ability for developers to create custom maps of whatever shape and size they like, and have them be playable in the game.

Baseline and after evidence paths are listed in `Concrete Steps`. Update this section with final command transcripts and any notable evidence after implementation.

Baseline browser evidence:

    plans/12-custom-authored-maps/screenshots/before-implementation-1.png
    plans/12-custom-authored-maps/screenshots/before-implementation-2.png
    plans/12-custom-authored-maps/screenshots/before-implementation-3.png
    plans/12-custom-authored-maps/videos/before-implementation-1.webm

After browser evidence:

    plans/12-custom-authored-maps/screenshots/after-implementation-1.png
    plans/12-custom-authored-maps/screenshots/after-implementation-2.png
    plans/12-custom-authored-maps/screenshots/after-implementation-3.png
    plans/12-custom-authored-maps/screenshots/after-implementation-4.png
    plans/12-custom-authored-maps/videos/after-implementation-1.webm

Browser smoke note: JSON import was tested with a pasted `Imported Demo` map. The imported map appeared as a session catalog entry with five tiles and a five-tile route.

Final validation transcript:

    Test Files  3 passed (3)
    Tests  56 passed (56)
    npm run build passed
    npm run build:frontend passed

## Interfaces and Dependencies

No new npm dependencies should be added for v1. The implementation should use TypeScript, Pixi.js, `@pixi/ui`, existing hex math helpers, existing pathfinding, and browser clipboard/prompt APIs.

Public exports expected by completion:

    export interface AuthoredMapTileDefinition {
      q: number;
      r: number;
      buildable?: boolean;
    }

    export interface AuthoredMapDefinition {
      id: string;
      label: string;
      entrance: HexCoord;
      goal: HexCoord;
      tiles: readonly AuthoredMapTileDefinition[];
    }

    export type BoardMapSource =
      | { kind: "generated"; label: string; settings: MapGenerationSettings }
      | { kind: "authored"; id: string; label: string };

    export function validateAuthoredMapDefinition(definition: AuthoredMapDefinition): AuthoredMapDefinition;
    export function createAuthoredBoard(definition: AuthoredMapDefinition): BoardState;
    export function createGameStateFromAuthoredMap(definition: AuthoredMapDefinition): GameState;

The exact function signatures may add readonly return copies or helper options if the implementation needs them, but the public capability must remain equivalent and documented.

Change note: This plan was created from the issue #12 planning conversation. The user selected editor plus catalog, export/import JSON, bounded map size 5-250, core editor tools, clipboard/prompt JSON I/O, and a session catalog for imported maps.

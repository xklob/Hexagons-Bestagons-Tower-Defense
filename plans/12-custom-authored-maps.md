# Add custom-authored maps with editor, JSON sharing, and project saving

This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds.

This plan follows `PLANS.md` in the repository root. Save this file at `plans/12-custom-authored-maps.md`.

## Purpose / Big Picture

GitHub issue #12 asks for developers to create custom maps of whatever shape and size they like, then play those maps in EDHB. After this change, contributors can choose between generated maps and authored maps before a run starts, edit a hex map directly in the Pixi setup screen, export that authored map as JSON, import pasted JSON back into the current browser session, save valid authored maps into the checked-in project catalog, delete project-authored maps, and start the normal tower-defense run on the authored layout.

This work matters because map topology becomes contributor-authored game content instead of only deterministic generated shapes. A contributor can prove it working by running tests that validate authored map definitions and project-file catalog behavior, opening the Pixi starter, editing a map, saving it to the project, deleting a project map, copying JSON, importing it as a session catalog entry, selecting it, starting the run, building towers, and watching enemies follow the authored entrance-to-goal path.

## Progress

- [x] (2026-05-04T04:50Z) Created this ExecPlan after reviewing GitHub issue #12, current generated map implementation, frontend setup flow, control documents, and the user's scope choices.
- [x] (2026-05-04T04:52Z) Captured baseline screenshots and video before changing frontend-visible code.
- [x] (2026-05-04T05:03Z) Added authored map types, validation, board creation, exports, seed map content, and tests.
- [x] (2026-05-04T05:03Z) Updated game state and snapshots so generated and authored boards share a source descriptor.
- [x] (2026-05-04T05:05Z) Added Pixi setup support for generated maps, project/session authored catalog maps, editing tools, JSON copy, and JSON import.
- [x] (2026-05-04T05:07Z) Updated root control documents to match the new current capability and roadmap shift.
- [x] (2026-05-04T05:11Z) Ran validation, captured after screenshots and video, compared before/after evidence, fixed a mobile editor overlap, reran validation, and recorded outcomes.
- [x] (2026-05-04T07:52Z) Reopened this plan after the user noticed edited maps could not be permanently saved into the repo/project.
- [x] (2026-05-04T07:52Z) Added `assets/authored-maps/` with one JSON file per seed map plus a browser-facing index, and added local project-map file helpers with focused tests.
- [x] (2026-05-04T07:52Z) Added a local-only Vite dev-server API for project map save/delete, configured `assets/` as the static frontend public directory, and wired Pixi controls for loading, saving, overwriting, and deleting project-authored maps.
- [x] (2026-05-04T07:52Z) Ran `npm run typecheck` after the Vite/frontend integration and updated root control documents for the new local-dev project catalog.
- [x] (2026-05-04T07:57Z) Ran full validation, Vite save/delete smoke checks, browser screenshots, a workflow video, and page-error inspection for the project save/delete follow-up.
- [x] (2026-05-04T13:33Z) Removed the duplicated TypeScript definitions for Training Pass and Crooked Crossing so checked-in authored map content lives only in `assets/authored-maps/*.json`.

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

- Observation: The first issue #12 implementation intentionally stopped at session JSON import/export, so edited maps did not become repo artifacts unless a contributor copied JSON out manually.
  Evidence: `PRODUCT.md` said there was no durable storage surface, localStorage save slot, production map browser, or external file-backed content pipeline; `src/frontend/main.ts` stored imports in `sessionAuthoredMaps`.

- Observation: The browser starter cannot write repo files from a static build, so project saving needs an explicit local development write boundary.
  Evidence: The implementation now mounts `POST` and `DELETE` routes under `__edhb/authored-maps` only through the Vite dev server in `vite.config.ts`; static builds can read committed JSON from `assets/authored-maps/` but cannot write files.

- Observation: The seed project maps were represented twice after project-map saving was added.
  Evidence: `assets/authored-maps/training-pass.json` and `assets/authored-maps/crooked-crossing.json` contained the same named maps that were also hardcoded in `src/backend/game/authoredMaps.ts`.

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

- Decision: Store project-authored maps as one JSON file per map under `assets/authored-maps/`, with `index.json` as the browser-facing catalog.
  Rationale: One file per map makes saves, deletes, reviews, and merge conflicts easier to reason about than a monolithic catalog, while Vite can serve `assets/` to both dev and static frontend builds.
  Date/Author: 2026-05-04 / Codex.

- Decision: Make project save/delete a local Vite dev-server capability rather than a production persistence layer.
  Rationale: A browser-only static build cannot write repo files, and adding a real backend would exceed the current Pixi starter architecture. The local API gives contributors durable repo artifacts without changing authoritative simulation ownership.
  Date/Author: 2026-05-04 / Codex.

- Decision: Allow deletion of project-authored maps from the frontend, including seed examples that live in the project catalog.
  Rationale: The user selected project-map deletion scope, and project catalog files are intended to be normal repo content rather than immutable baked-in runtime data.
  Date/Author: 2026-05-04 / Codex.

- Decision: Remove the TypeScript built-in authored map catalog and keep named project map content only in JSON.
  Rationale: Once the browser-visible project catalog exists, duplicating Training Pass and Crooked Crossing in TypeScript creates drift risk and unclear ownership.
  Date/Author: 2026-05-04 / Codex.

## Outcomes & Retrospective

Implemented and validated. EDHB now supports bounded custom-authored maps through public TypeScript APIs, checked-in project-authored JSON maps, map-source snapshots, a Pixi setup catalog, a pre-run map editor, clipboard/prompt JSON sharing for session imports, and local-dev `Save to Project` / `Delete` controls backed by the Vite dev server. The existing generated-map default still works, authored maps run through the same `RunController`, pathing, tower placement, waves, and snapshot flow, project map files are durable repo artifacts under `assets/authored-maps/`, and root control documents describe the current capability and remaining production-persistence limits. Training Pass and Crooked Crossing now live only in JSON files instead of being duplicated in TypeScript.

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

Create authored-map validation and board construction near current map generation. It can live in `src/backend/game/mapGeneration.ts` if the file stays readable, or in a new adjacent `src/backend/game/authoredMaps.ts` if separating the authoring path keeps ownership clearer. Export `MIN_AUTHORED_MAP_TILES = 5`, `MAX_AUTHORED_MAP_TILES = 250`, `validateAuthoredMapDefinition`, `createAuthoredBoard`, and `createGameStateFromAuthoredMap` through `src/index.ts`. Validation must reject duplicate coordinates, non-integer coordinates, too few or too many tiles, missing entrance or goal, equal entrance and goal, empty labels or ids for catalog maps, duplicate catalog ids, and maps with no valid entrance-to-goal path. Validation errors should be clear `RangeError` or `Error` messages before a run starts.

Update `src/backend/game/createDefaultGameState.ts` so generated creation remains the default and authored creation uses the same state initialization path after receiving a board. Avoid duplicating player, wave, and entity initialization. A helper such as `createGameStateFromBoard(board: BoardState): GameState` can centralize path computation and state construction if that keeps generated and authored paths identical.

Then update frontend setup. Replace the single generated settings state with a setup map source state that can represent generated settings, a selected authored catalog map, or an edited draft map. Add project-authored maps from `assets/authored-maps/`, session maps imported from JSON, and a current editor draft. Add Pixi setup controls for `Generated`, `Authored`, and `Edit` modes. Preserve the existing generated shape/radius controls in Generated mode.

In Authored mode, show a small catalog selector with project and session maps. The selector should display the chosen map label, tile count, route length, entrance, and goal. Starting a run should create `RunController(createGameStateFromAuthoredMap(selectedDefinition))`.

In Edit mode, add core editor tools: add tile, erase tile, set entrance, set goal, and toggle buildable. Board clicks in edit mode should apply the selected editor tool instead of selecting a tile for tower building. Add-tile must support clicking empty neighboring grid positions. Use axial coordinate math to convert a screen point to the nearest axial hex coordinate, then create a tile at that coordinate. Erase should reject removing entrance or goal unless the tool first moves those endpoints. Set entrance and set goal should create the tile if needed and mark endpoints non-buildable. Toggle buildable should never make entrance or goal buildable. Each edit should rebuild a preview authored board when valid, or keep a clear frontend validation notice when invalid.

For JSON I/O, add Pixi buttons `Copy JSON` and `Import JSON` in setup. `Copy JSON` serializes the current edited map or selected authored map with stable key order and writes it to `navigator.clipboard.writeText` when available. If clipboard write fails, use `window.prompt` with the JSON text so the user can copy manually. `Import JSON` uses `window.prompt` to ask for pasted JSON, parses and validates it through the public authored map validation, adds it to the session catalog, selects it, and updates the preview. Invalid JSON or invalid maps should not replace the current setup state; they should update the frontend notice.

For project persistence, add `assets/authored-maps/index.json` and one JSON file per project-authored map. Configure Vite with `publicDir: "assets"` so the frontend can load the committed catalog from `/authored-maps/index.json` in dev and static builds. Keep project map content in those JSON files only so the TypeScript backend owns validation and board construction without duplicating named map data.

Add a local-only Vite dev-server API under `/__edhb/authored-maps`. `GET /capabilities` reports whether project writes are available. `POST /__edhb/authored-maps` accepts a prompted name, authored-map definition, and optional overwrite flag; it slugifies the name into the map id and filename, validates the map with existing authored-map validation, writes the map JSON, and rewrites the index. If the id already exists and overwrite is false, return a conflict so the frontend can ask for confirmation. `DELETE /__edhb/authored-maps/:id` deletes the selected project map JSON and removes it from the index. These routes must not be described as production persistence.

Add Pixi buttons for `Save to Project` and `Delete`. Save should work from Authored or Edit mode after validating the current map and prompting for a map name. Delete should be enabled only for selected project-authored maps, confirm before deleting, then select the next remaining map or move the deleted definition into Edit mode if no authored maps remain. Static builds should load committed project maps but show save/delete as unavailable because the local Vite API is absent.

Update rendering only as much as needed for authored editing. Continue drawing board cells, routes, endpoint colors, and non-buildable/blocked states from snapshots where possible. In editor mode, draw a hover or selected-tool preview for the nearest hex when the pointer is over the board. Keep all visible controls inside Pixi; utility browser prompts are allowed only for JSON transfer.

Update tests. Add authored map tests in `tests/simulation.test.ts` or a new `tests/authoredMaps.test.ts`. Cover valid authored board creation, duplicate coordinate rejection, bounds rejection, missing endpoint rejection, endpoint non-buildability, no-path rejection, snapshot source exposure, deterministic JSON-friendly definitions, and public `RunController` playability on an authored map. Update existing generated map expectations to pass after adding map source fields.

Update docs after behavior is implemented. `README.md` should show the new public authored-map API and mention browser editor/import/export plus local project save/delete. `PRODUCT.md` should list custom-authored maps, the current editor tools, checked-in project JSON catalog, session JSON import/export, and local-dev save/delete as current capability while still saying there is no production content management system or deployed persistence. `ROADMAP.md` should move durable map catalog language out of future work and leave production content pipelines, richer terrain, and player-facing persisted libraries as future work. `ARCHITECTURE.md` should describe generated and authored board creation paths, project map JSON ownership, Vite dev API boundaries, map source snapshots, and the frontend setup/editor boundary.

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

Follow-up validation commands for project save/delete:

    npm run typecheck
    npm test
    npm run build
    npm run build:frontend
    npm run validate

Follow-up validation passed:

    npm run validate
    # typecheck passed
    # 4 test files passed, 61 tests passed
    # package build passed
    # frontend build passed

Follow-up dev-server smoke checks:

    npm run dev -- --host 127.0.0.1
    curl -s http://127.0.0.1:5173/authored-maps/index.json
    curl -s http://127.0.0.1:5173/__edhb/authored-maps/capabilities
    curl -s -X POST http://127.0.0.1:5173/__edhb/authored-maps ...
    curl -s -X DELETE http://127.0.0.1:5173/__edhb/authored-maps/<id>

Follow-up dev-server smoke passed:

    static index, capabilities, save, file write, delete, and file cleanup passed

Capture after artifacts at the same viewport classes and include editor/import/catalog states:

    plans/12-custom-authored-maps/screenshots/after-implementation-1.png
    plans/12-custom-authored-maps/screenshots/after-implementation-2.png
    plans/12-custom-authored-maps/screenshots/after-implementation-3.png
    plans/12-custom-authored-maps/screenshots/after-implementation-4.png
    plans/12-custom-authored-maps/videos/after-implementation-1.webm

## Validation and Acceptance

Backend acceptance: authored map tests pass. A valid authored definition creates a board with the requested present tiles, non-buildable endpoints, a valid path, and a snapshot `board.mapSource.kind` of `authored`. Invalid JSON-shaped data and invalid topology fail before a run starts with clear errors. The default `new RunController()` still starts from the generated spiral map.

Simulation acceptance: a `RunController` created from an authored map can start the existing wave sequence, spawn enemies on the authored path, build towers on buildable authored tiles, reject no-path tower placements, reroute active enemies after valid builds and sells, and expose deterministic snapshots for the same initial state and commands.

Frontend acceptance: the Pixi starter opens with setup controls that can switch between generated, authored catalog, and edit modes. Generated map behavior still works. Project-authored maps and imported session maps can be selected and started. Edit mode can add tiles, erase tiles, set entrance, set goal, toggle buildable, copy JSON, import valid JSON, reject invalid JSON without losing the current map, and start a run on the edited/imported map.

Project catalog acceptance: `assets/authored-maps/index.json` lists one JSON file per project-authored map. The browser loads project maps from that static catalog. `Save to Project` prompts for a name, slugifies it into the saved map id/file through the Vite API, validates before writing, asks before overwriting an existing id, updates the catalog selection, and leaves a repo-visible JSON/index diff. `Delete` is enabled only for selected project-authored maps, confirms first, removes the JSON file and index entry through the Vite API, and leaves generated maps plus session imports unaffected.

Visual acceptance: before and after screenshots/videos exist under the plan artifact directory. Compare them directly. The after UI must pass the `DESIGN.md` quality bar across desktop, narrow desktop/tablet, and mobile: no text overlap, no clipped controls, readable disabled states, intentional button alignment, consistent spacing, and board-first composition. Fix visible regressions before calling the plan complete.

Documentation acceptance: `README.md`, `PRODUCT.md`, `ROADMAP.md`, and `ARCHITECTURE.md` match the implemented behavior. They must not claim localStorage persistence, deployed map sharing, terrain weights, multiple entrances, multiple goals, or a final production content editor.

## Idempotence and Recovery

Backend map construction and validation must be pure and deterministic. Re-validating the same authored definition should produce the same accepted shape or the same error. Tests and build commands are safe to repeat.

If editor changes produce an invalid draft, the frontend should keep the last valid preview visible when practical and show a notice explaining what must be fixed. Invalid import must leave the current setup state untouched. If clipboard access fails, the copy action should fall back to a prompt containing the JSON.

If browser automation fails, keep backend validation and frontend build passing, record the limitation in `Surprises & Discoveries`, and use the Vite HTTP smoke check as a fallback only after attempting the required `agent-browser` workflow.

Project save/delete smoke tests should use a temporary map name and then delete it so the final worktree only contains intentional seed catalog files. If a smoke test fails after writing a temporary map, remove that map file and its index entry before rerunning validation.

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

Follow-up validation transcript:

    Test Files  4 passed (4)
    Tests  61 passed (61)
    npm run build passed
    npm run build:frontend passed

Follow-up browser evidence:

    plans/12-custom-authored-maps/screenshots/after-project-save-1.png
    plans/12-custom-authored-maps/screenshots/after-project-save-2.png
    plans/12-custom-authored-maps/screenshots/after-project-save-3.png
    plans/12-custom-authored-maps/screenshots/after-project-save-4.png
    plans/12-custom-authored-maps/videos/after-project-save-1.webm

Follow-up browser smoke note: the screenshots show project-authored catalog selection with `Save to Project` and `Delete`, edit mode with `Save to Project`, narrow layout, and mobile layout. `agent-browser errors` reported no page errors; console output contained only normal Vite debug connection logs.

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

Follow-up change note: The user later noticed edited maps were not permanently saved into the repo/project. The follow-up adds local-dev `Save to Project` and `Delete` behavior, one checked-in JSON file per project map, and a Vite-only file write API while preserving the static frontend's read-only behavior.

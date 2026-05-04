# Refactor frontend main into focused modules

This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds.

This plan follows `PLANS.md` in the repository root. Save this file at `plans/13-frontend-main-refactor.md`.

## Purpose / Big Picture

GitHub issue #30 asks for `src/frontend/main.ts` to become manageable. At the start of this plan the file is 2,572 lines long and owns browser startup, Pixi layer setup, map setup state, project-authored map loading and saving, editor tools, board drawing, entity drawing, HUD drawing, button positioning, formatting, and low-level widget creation. After this change, a contributor should be able to read `src/frontend/main.ts` as the browser entry point instead of a whole application module. The visible Pixi starter should behave the same, but the implementation should be split into focused frontend modules with classes for stateful renderers/controllers and pure helper functions for deterministic transforms.

This is an internal refactor, so the user-visible proof is parity: the same setup screens, editor controls, tower controls, wave animation, and project-authored map workflow still work after the split. The internal proof is that `wc -l src/frontend/main.ts` reports fewer than 400 lines, `npm run validate` passes, and focused tests cover extracted pure helpers.

## Progress

- [x] (2026-05-04T16:35Z) Created this ExecPlan after reviewing issue #30, `src/frontend/main.ts`, existing `src/frontend/lib.ts`, package dependencies, current control documents, and the user's decision to use explicit classes plus a small renderer interface.
- [x] (2026-05-04T16:38Z) Captured baseline screenshots and video before frontend-visible edits.
- [x] (2026-05-04T16:54Z) Extracted frontend modules, kept typecheck passing, and reduced `src/frontend/main.ts` from 2,572 lines to 32 lines.
- [x] (2026-05-04T16:54Z) Added focused tests for extracted pure helpers; `npm test` passed with 5 test files and 66 tests.
- [x] (2026-05-04T16:54Z) Updated `ARCHITECTURE.md` to describe the new frontend module ownership.
- [x] (2026-05-04T17:00Z) Ran full validation, captured after screenshots and video, compared visual evidence, fixed an initial notice parity issue, reran validation, and recorded outcomes.

## Surprises & Discoveries

- Observation: Issue #30 is intentionally about file size and maintainability rather than new behavior.
  Evidence: `gh issue view 30 --repo xklob/EDHB` says `src/frontend/main.ts` is over 2000 lines and asks to refactor as much code as reasonable into library files and helpers, prioritizing library-style code where possible.

- Observation: `src/frontend/main.ts` currently has no broad module structure to reuse.
  Evidence: `rg --files src/frontend tests | sort` shows only `src/frontend/main.ts`, `src/frontend/lib.ts`, `src/frontend/styles.css`, and backend-focused test files.

- Observation: The user explicitly prefers classes over factory functions for this refactor.
  Evidence: During planning, the user said classes are easier to read and maintain here, and asked about a base renderer interface for classes like `HudRenderer`.

- Observation: The extraction met the line-count target without creating a same-sized replacement module.
  Evidence: `wc -l src/frontend/main.ts src/frontend/*.ts | sort -n` reported `32 src/frontend/main.ts`; the largest extracted file was `586 src/frontend/hudRenderer.ts`.

- Observation: Extracted helper coverage increased the test suite from 61 to 66 tests.
  Evidence: `npm test` reported `Test Files 5 passed (5)` and `Tests 66 passed (66)`.

- Observation: The first generated desktop baseline screenshot was incomplete, so it was refreshed from a detached clean worktree at `HEAD` before final comparison.
  Evidence: `git worktree add --detach /tmp/edhb-baseline HEAD` served the pre-refactor app on port 5174, and `plans/13-frontend-main-refactor/screenshots/before-implementation-1.png` was recaptured from that clean source.

- Observation: The first refactored generated screenshot initially showed `Ready` instead of the baseline `Loaded project-authored maps.` notice.
  Evidence: Visual comparison of `before-implementation-1.png` and the first `after-implementation-1.png` showed the mismatch; moving the first render until after project-authored map loading restored the baseline notice.

## Decision Log

- Decision: Use explicit classes for stateful frontend subsystems and pure helper functions for deterministic transforms.
  Rationale: The user found function factories confusing because they are class-like without using class syntax. Classes make subsystem ownership easier to scan and match the user's maintainability preference.
  Date/Author: 2026-05-04 / Codex.

- Decision: Add a small generic renderer interface but do not add a base renderer class unless real shared implementation appears.
  Rationale: `Renderer<TState> { render(state: TState): void; destroy?(): void }` gives renderers a shared shape without forcing inheritance. A base class would add coupling if it only exists to share a name.
  Date/Author: 2026-05-04 / Codex.

- Decision: Preserve current frontend behavior and visual design.
  Rationale: Issue #30 is a quality-of-life refactor. UI redesign, new gameplay controls, new dependencies, or backend contract changes would increase risk and make parity harder to validate.
  Date/Author: 2026-05-04 / Codex.

## Outcomes & Retrospective

Completed. `src/frontend/main.ts` is now a 32-line browser startup file. Stateful frontend work is split into `FrontendGameApp`, `BoardRenderer`, `HudRenderer`, `SetupController`, and `ProjectMapClient`; deterministic transforms live in pure helper modules with focused tests. The Pixi UI remains visually equivalent across generated, authored, edit, and mobile setup states, and the wave-start video still shows the run starting from canvas controls.

## Context and Orientation

EDHB is a TypeScript prototype for a 2D hex tower-defense game. The backend simulation is authoritative: callers enqueue commands through `RunController.enqueueCommand`, advance time with `RunController.tick`, and inspect copy-safe `RunSnapshot` values. Frontend code must render snapshots and submit public commands; it must not mutate `GameState` or import private simulation systems.

The current frontend uses Pixi.js and `@pixi/ui`. `index.html` provides a single `stage-host` element. `src/frontend/main.ts` creates a Pixi `Application`, draws the board and HUD on canvas layers, loads project-authored maps from `assets/authored-maps/`, writes project maps only through the local Vite dev API, lets contributors choose generated/authored/edit setup modes before starting a run, then builds, upgrades, sells, pauses, resets, and renders waves from snapshots. `src/frontend/lib.ts` already owns a few drawing and pointer helpers such as `drawHex`, `toScreen`, `findTileAtPoint`, and `findNearestHexCoordAtPoint`.

Root control documents are relevant. `CODESTYLE.md` requires TypeScript ESM imports, short modules with clear responsibility, explicit public boundary types, file headers, comments for every named function and class method, and inline comments for non-obvious math or state transitions. `ARCHITECTURE.md` currently names only `src/frontend/main.ts` as the Pixi starter owner, so it must be updated when the frontend is split into durable modules. `PRODUCT.md` should not change unless behavior changes. `ROADMAP.md`, `DESIGN.md`, and `CODESTYLE.md` should not change unless implementation reveals stale direction, design language, or style policy.

## Plan of Work

Start by capturing baseline visual evidence before editing frontend-visible code. Run the app through Vite, open it with `agent-browser`, and save desktop, narrow desktop or tablet, and mobile screenshots under `plans/13-frontend-main-refactor/screenshots/`. Record a short baseline workflow video under `plans/13-frontend-main-refactor/videos/`. The baseline should include generated setup, authored setup, edit mode, selected tile state, placed tower inspection, and an active wave if practical.

Then split `src/frontend/main.ts` into focused modules under `src/frontend/`. Keep `main.ts` as the entry point that gets the DOM host, initializes Pixi, creates renderers/controllers, wires pointer, resize, and ticker events, loads project-authored data, and calls render. Do not move application startup to another giant file.

Add a small shared renderer interface in a frontend module such as `src/frontend/renderers.ts` or `src/frontend/rendering.ts`:

    export interface Renderer<TState> {
      render(state: TState): void;
      destroy?(): void;
    }

Add a `BoardRenderer` class for board, path, range, selection, towers, enemies, projectiles, and combat effects. It should own the Pixi `Graphics` layers needed for tactical drawing and expose `render(state: BoardRenderState): BoardLayout`. It may return the latest layout so pointer handling can translate canvas points into board coordinates. Keep drawing helpers that do not need renderer state as exported pure functions.

Add a `HudRenderer` class for HUD panels, text, buttons, progress bar, HUD hit areas, and button state synchronization. It should own the persistent Pixi UI controls and Pixi HUD layers. It should implement `Renderer<HudRenderState>`, expose `getHitAreas()`, and receive callbacks for Start, Pause, Reset, Build, Upgrade, Sell, tower selection, setup mode changes, editor tools, JSON import/export, and project save/delete.

Add a `SetupController` class for pre-run generated/authored/edit setup state. It should own `setupMode`, generated map settings, project and session authored map catalogs, selected authored map id, editor draft, editor tool, setup validation message, locked selection, and project write availability. It should expose methods for mode changes, generated setting changes, authored map cycling, editor tool application, JSON import/export state updates, project map updates, setup locking/resetting, and reading the current valid setup selection. Pure editor transforms should live outside the class so they can be tested directly.

Add a `ProjectMapClient` class or module for browser project-authored map IO. It should own static catalog fetches, capabilities fetches, save requests, delete requests, response parsing, and API error formatting. Keep pure response parsing functions exported for Vitest coverage.

Extract pure helper modules for HUD metrics, tower stat formatting, tile/setup/notice copy formatting, authored map catalog operations, editor draft transforms, project-map parsing, and DOM/pointer utilities. Pure helpers must take all needed inputs as parameters and avoid reading Pixi app state, DOM globals, or module-level mutable state.

Update `src/frontend/lib.ts` by either keeping it as a compatibility barrel for geometry helpers or splitting it into clearer modules while adjusting imports. Avoid leaving unrelated helpers in a vague `lib.ts` if new names make ownership clearer.

Add focused tests, likely in a new `tests/frontendHelpers.test.ts`, for pure extracted behavior. Cover HUD metric bounds for desktop, narrow, and mobile dimensions; tower catalog and placed tower stat formatting; editor draft add/erase/endpoint/buildability transforms; authored catalog upsert and duplicate import id behavior; and project-map index/save/delete response parsing. Do not test Pixi classes directly unless a simple construction test is low-friction; visual and runtime behavior are covered by browser evidence.

Update `ARCHITECTURE.md` after the module split. The codemap should describe the frontend module groups and the main frontend interaction flow should say `main.ts` orchestrates frontend modules rather than owning every behavior directly. Keep root docs synchronized only with actual implemented module boundaries.

Throughout implementation, keep the ExecPlan current. Record unexpected compiler, test, browser, or visual findings in `Surprises & Discoveries`; record any module-boundary changes in `Decision Log`; update `Progress` after each stopping point.

## Concrete Steps

From `/home/caleb/EDHB`, confirm the current size:

    wc -l src/frontend/main.ts
    # 2572 src/frontend/main.ts

Create artifact directories:

    mkdir -p plans/13-frontend-main-refactor/screenshots plans/13-frontend-main-refactor/videos

Load the browser workflow:

    agent-browser skills get core

Start the unchanged app for baseline capture:

    npm run dev -- --host 127.0.0.1

Capture baseline artifacts:

    plans/13-frontend-main-refactor/screenshots/before-implementation-1.png
    plans/13-frontend-main-refactor/screenshots/before-implementation-2.png
    plans/13-frontend-main-refactor/screenshots/before-implementation-3.png
    plans/13-frontend-main-refactor/videos/before-implementation-1.webm

After implementation, run:

    npm run typecheck
    npm test
    npm run build
    npm run build:frontend
    npm run validate
    wc -l src/frontend/main.ts

Final validation passed:

    npm run validate
    # typecheck passed
    # Test Files 5 passed (5)
    # Tests 66 passed (66)
    # package build passed
    # frontend build passed

Final size check passed:

    wc -l src/frontend/main.ts src/frontend/*.ts | sort -n
    # 32 src/frontend/main.ts
    # largest extracted module: 586 src/frontend/hudRenderer.ts

Capture matching after artifacts:

    plans/13-frontend-main-refactor/screenshots/after-implementation-1.png
    plans/13-frontend-main-refactor/screenshots/after-implementation-2.png
    plans/13-frontend-main-refactor/screenshots/after-implementation-3.png
    plans/13-frontend-main-refactor/screenshots/after-implementation-4.png
    plans/13-frontend-main-refactor/videos/after-implementation-1.webm

## Validation and Acceptance

Code acceptance: `src/frontend/main.ts` is under 400 lines and reads as startup/orchestration. New frontend modules have clear responsibilities, file headers, comments for every class, interface, and named function, and no obvious single replacement monolith. Frontend code continues to depend on public backend exports and snapshots rather than simulation internals.

Test acceptance: `npm run validate` passes. Focused Vitest coverage exists for extracted pure helpers and would catch obvious regressions in editor transforms, catalog operations, project-map parsing, HUD metric calculation, and stat formatting.

Browser acceptance: after starting `npm run dev`, the Pixi starter still loads project-authored maps, switches between Generated/Authored/Edit setup modes, edits maps, starts a run, selects tiles, builds towers, inspects placed towers, upgrades, sells, pauses/resumes, resets, shows notices, and animates enemies/projectiles/effects. Before and after screenshots/videos are saved in the plan artifact directories and manually inspected for visual parity, spacing, clipping, text fit, disabled states, click handling, and browser errors.

Documentation acceptance: `ARCHITECTURE.md` accurately describes the new frontend module layout and does not imply that `src/frontend/main.ts` owns all Pixi starter behavior directly. Other root control docs remain unchanged unless behavior or policy actually changed.

## Idempotence and Recovery

This refactor should be additive first and subtractive second. Create new modules, move focused code into them, run typecheck frequently, then shrink `main.ts`. If a split introduces a hard-to-debug behavior change, keep the smaller extracted pure helper and temporarily route through the old code path until parity is restored. Do not change committed authored map content while testing project save/delete; if a smoke test writes a temporary project map, delete it through the dev API or remove the generated file and index entry before completion.

The browser screenshots and videos are durable plan artifacts. If baseline capture fails because a browser binary is unavailable, document the failure in `Surprises & Discoveries` and continue with `npm run validate` plus a Vite HTTP smoke check, but do not silently omit the visual-validation limitation.

## Artifacts and Notes

Baseline artifacts captured before frontend source edits:

    plans/13-frontend-main-refactor/screenshots/before-implementation-1.png
    plans/13-frontend-main-refactor/screenshots/before-implementation-2.png
    plans/13-frontend-main-refactor/screenshots/before-implementation-3.png
    plans/13-frontend-main-refactor/screenshots/before-implementation-4.png
    plans/13-frontend-main-refactor/videos/before-implementation-1.webm

After artifacts captured after the refactor:

    plans/13-frontend-main-refactor/screenshots/after-implementation-1.png
    plans/13-frontend-main-refactor/screenshots/after-implementation-2.png
    plans/13-frontend-main-refactor/screenshots/after-implementation-3.png
    plans/13-frontend-main-refactor/screenshots/after-implementation-4.png
    plans/13-frontend-main-refactor/videos/after-implementation-1.webm

Visual comparison notes: the generated, authored, edit, and mobile states retain the same panel composition, board placement, button grouping, route drawing, and text fit. The initial generated notice was corrected to match the baseline `Loaded project-authored maps.` state. No browser page errors were reported during the after capture, and only normal Vite connection debug logs appeared before clearing the console.

## Interfaces and Dependencies

Use only existing dependencies: TypeScript, Pixi.js, `@pixi/ui`, Vite, Vitest, and `agent-browser`. Do not add another frontend framework, rendering stack, persistence layer, or browser runtime.

The planned internal frontend interfaces are:

    export interface Renderer<TState> {
      render(state: TState): void;
      destroy?(): void;
    }

    export interface BoardRenderState {
      snapshot: RunSnapshot;
      selectedTile: BoardTileSnapshot | undefined;
      selectedTower: TowerCatalogEntrySnapshot | undefined;
      placedTower: RunSnapshot["towers"][number] | undefined;
    }

    export interface HudRenderState {
      snapshot: RunSnapshot;
      paused: boolean;
      selectedTile: BoardTileSnapshot | undefined;
      selectedTower: TowerCatalogEntrySnapshot | undefined;
      placedTower: RunSnapshot["towers"][number] | undefined;
      selectedTowerType: TowerTypeId;
      setup: SetupViewState;
      latestNotice: string;
    }

Exact names may change during implementation if a clearer local pattern emerges, but the boundaries must remain: `main.ts` orchestrates, renderers draw, setup/project classes own frontend-only state and IO, and pure helpers stay directly testable.

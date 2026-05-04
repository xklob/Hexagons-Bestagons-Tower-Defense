# Show tower info on occupied tile selection

This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds.

This plan follows `PLANS.md` in the repository root. Save this file at `plans/09-tower-info-on-selection.md`.

## Purpose / Big Picture

EDHB currently lets browser users select a tile and build towers from the canvas HUD, but selecting a tile that already has a tower only says that the tile is blocked. After this change, clicking an occupied tower tile will turn that same selected-tile panel into a tower details panel. The player will see which tower exists there and its current useful stats, including range, damage, and actual fire rate after boost support is considered.

This matters because tower selection is the natural inspection action in a tower-defense game. A user can see the change working by opening the Pixi starter, building a tower, clicking that tower tile, and reading tower-specific stats in the existing build panel area instead of seeing only blocked-tile copy.

## Progress

- [x] (2026-05-04T02:00Z) Verified GitHub issue #23 is open, unchanged, and has no comments; verified the worktree is clean on `master`.
- [x] (2026-05-04T02:00Z) Created this ExecPlan after reviewing the current Pixi HUD, snapshot model, boost fire-rate logic, root control docs, and prior tower-diversity plan.
- [x] (2026-05-04T02:03Z) Captured baseline desktop, narrow desktop, and mobile screenshots plus a desktop workflow video from the unchanged app before editing frontend-visible code.
- [x] (2026-05-04T02:04Z) Added placed-tower stats and actual effective fire rate to public snapshots with tests.
- [x] (2026-05-04T02:08Z) Updated the Pixi selected-tile panel so occupied tower tiles show tower details and hide build controls.
- [x] (2026-05-04T02:09Z) Updated current-truth, architecture, and README documentation.
- [x] (2026-05-04T02:10Z) Ran validation, captured after screenshots and video, compared visual artifacts, and recorded the outcome.

## Surprises & Discoveries

- Observation: The baseline UI already shows the currently selected catalog tower's stats on an occupied tile, but it does not inspect the placed tower itself.
  Evidence: `plans/09-tower-info-on-selection/screenshots/before-implementation-1.png` shows `Tile -1,0`, `Blocked by tower`, the tower picker, and `Basic Tower` catalog stats rather than an occupied-tower details state.

- Observation: The existing selected-tile panel has enough room for placed-tower inspection on desktop, narrow desktop, and mobile once picker controls are hidden for occupied tiles.
  Evidence: `plans/09-tower-info-on-selection/screenshots/after-implementation-1.png`, `after-implementation-2.png`, and `after-implementation-3.png` show the occupied basic tower details without text overlap or clipped controls.

## Decision Log

- Decision: Treat issue #23 as a snapshot-contract plus Pixi HUD change rather than a frontend-only lookup.
  Rationale: The issue asks for actual fire rate when boosted. The frontend should not duplicate gameplay boost rules, and `ARCHITECTURE.md` says render-relevant values belong in snapshots.
  Date/Author: 2026-05-04 / Codex.

- Decision: Keep historical counters such as total damage, kills, and shots fired out of scope.
  Rationale: The issue explicitly describes those counters as a future feature. Adding them now would require new runtime accumulation state unrelated to the requested occupied-tile inspection behavior.
  Date/Author: 2026-05-04 / Codex.

- Decision: Reuse the existing selected-tile/build panel for tower details instead of adding a separate panel.
  Rationale: The issue asks to show tower info in the same window as the build window, and the existing HUD layout already reserves that panel for selected tile context.
  Date/Author: 2026-05-04 / Codex.

## Outcomes & Retrospective

Implemented and validated. EDHB now exposes placed-tower inspection stats through `RunSnapshot`, including boost-adjusted effective fire rate, and the Pixi HUD uses those snapshot fields when a user selects an occupied tower tile. Empty tile selection still shows the tower picker and build controls, while occupied tile selection hides build controls and shows the placed tower type, tile id, range, fire rate, damage, and attack-specific stats. Documentation now matches the implemented behavior.

Validation passed with `npm run validate`, including 40 Vitest tests, package build, and frontend build. Browser evidence was captured before and after implementation across desktop, narrow desktop, and mobile viewports, with an extra after screenshot and video showing a boosted tower reporting `2.03/s` actual fire rate with `1.5/s` base rate.

## Context and Orientation

The public simulation boundary is `RunController.enqueueCommand`, `RunController.tick`, and `RunController.getSnapshot` in `src/backend/game/RunController.ts`. The frontend in `src/frontend/main.ts` creates a controller, sends public commands such as `buildTower`, and redraws from `RunSnapshot`. The frontend must not mutate `GameState` or copy gameplay constants that are already available in snapshots.

The selected-tile HUD lives in `src/frontend/main.ts`. The current `drawSelectedTilePanel` function shows the selected tile id, a tile state string from `formatTileState`, the currently selected tower catalog entry, and a stat grid from `buildTowerStatRows`. The build controls are positioned and enabled in `updateHudControls`. A tile snapshot currently only says whether it is blocked; the placed tower itself is available separately in `snapshot.towers`, where each `TowerSnapshot` includes `id`, `towerType`, `tileId`, `position`, `range`, `attackKind`, and `cooldownRemaining`.

Static tower content lives in `src/backend/game/content.ts`, public snapshot types live in `src/backend/game/types.ts`, public snapshots are assembled in `src/backend/game/snapshot.ts`, and boost-adjusted combat firing currently uses `getEffectiveFireRate` inside `src/backend/simulation/Simulation.ts`. "Actual fire rate" in this plan means the tower's current shots-per-second value after nearby boost towers are considered. Boost support does not stack; the strongest in-range boost multiplier wins.

`PRODUCT.md` must be updated because browser-visible current behavior changes. `ARCHITECTURE.md` must be updated because `TowerSnapshot` becomes a richer render contract for placed tower inspection. `README.md` should be checked for stale starter wording. `ROADMAP.md` does not need a feature-priority change because this is an incremental HUD inspection feature already aligned with the current phase. `DESIGN.md` and `CODESTYLE.md` guide validation and comments but should not change unless implementation reveals stale durable guidance.

`CODESTYLE.md` requires TypeScript ESM imports, explicit public boundary types, file headers, comments above named functions and class methods, and inline comments for non-obvious simulation or frontend state transitions. Tests should include comments because test files follow the same code-file documentation standards.

## Plan of Work

First capture baseline visual evidence. Start the unchanged app with `npm run dev`, load the local `agent-browser` workflow, and save screenshots under `plans/09-tower-info-on-selection/screenshots/` plus a workflow video under `plans/09-tower-info-on-selection/videos/`. The baseline should include desktop, narrow desktop or tablet, and mobile views after building a tower and selecting the occupied tower tile, proving the current behavior only shows blocked-tile information.

Then extend the backend snapshot contract. In `src/backend/game/types.ts`, add to `TowerSnapshot` the fields needed for tower details: `fireRate`, `effectiveFireRate`, `damage`, `projectileSpeed`, `projectileRadius`, `projectileMaxAge`, `beamWidth`, `splashRadius`, and `fireRateMultiplier`, using `number | null` for attack-specific stats that do not apply to every tower. In `src/backend/game/snapshot.ts`, populate these fields from each placed tower and compute `effectiveFireRate` with the same strongest-boost rule used by combat. To avoid duplicated gameplay logic, extract the effective fire-rate helper into an exported pure function in a backend module that both `Simulation.ts` and `snapshot.ts` can import. The helper should take all towers and one target tower and return `tower.fireRate * multiplier`, with multiplier staying `1` when no eligible boost tower is in range.

Update tests before or alongside the implementation. In `tests/simulation.test.ts`, expand the existing render-relevant snapshot coverage so a placed tower exposes attack stats. Add a focused test that builds a basic tower and an in-range boost tower through `RunController`, then asserts the basic tower snapshot has `fireRate: 1.5` and `effectiveFireRate` greater than `1.5`, specifically `1.5 * 1.35`. Also assert boost tower snapshots expose `fireRateMultiplier` and non-damage fields as `null` where appropriate.

Update the Pixi HUD after snapshot tests pass. In `src/frontend/main.ts`, add a helper such as `getSelectedPlacedTower` that finds a tower by `selectedTileId` from `snapshot.towers`. Pass that tower into selection drawing and HUD drawing. When a selected tile has a placed tower, draw the selected-tile panel as tower details: heading with formatted tower type, the tile id, a state line like `Tower installed`, and a stat grid built from the placed tower snapshot. Hide the tower picker buttons and the build button in that state because building is unavailable on occupied tiles. For empty selected tiles, preserve the current build panel, tower picker, affordability behavior, and range preview.

For the selection ring, show the placed tower's range when the selected tile is occupied instead of the currently selected catalog tower's placement preview. Use boost color for boost towers and command color for other towers, matching the existing entity range convention. Do not add human-facing strings to backend state.

Update documentation after behavior is implemented. In `PRODUCT.md`, describe that the Pixi starter shows selected placed-tower details, including boost-adjusted fire rate. In `ARCHITECTURE.md`, mention that tower snapshots include placed-tower inspection stats and effective fire rate so the frontend remains snapshot-driven. Check `README.md` for stale wording and update only if it omits or contradicts the selected-tower HUD behavior.

## Concrete Steps

From `/home/caleb/EDHB`, use these commands:

    agent-browser skills get core
    npm run dev -- --host 127.0.0.1
    npm run typecheck
    npm test
    npm run build:frontend
    npm run validate

Baseline browser evidence must be captured before editing `src/frontend/main.ts` or other frontend-visible behavior. Use these artifact paths:

    plans/09-tower-info-on-selection/screenshots/before-implementation-1.png
    plans/09-tower-info-on-selection/screenshots/before-implementation-2.png
    plans/09-tower-info-on-selection/screenshots/before-implementation-3.png
    plans/09-tower-info-on-selection/videos/before-implementation-1.webm

After implementation, repeat the same workflow and save:

    plans/09-tower-info-on-selection/screenshots/after-implementation-1.png
    plans/09-tower-info-on-selection/screenshots/after-implementation-2.png
    plans/09-tower-info-on-selection/screenshots/after-implementation-3.png
    plans/09-tower-info-on-selection/screenshots/after-implementation-4.png
    plans/09-tower-info-on-selection/videos/after-implementation-1.webm

## Validation and Acceptance

Backend acceptance: `npm test` includes a test proving placed tower snapshots expose base fire rate, effective fire rate, range, damage, and mode-specific stats. The boosted-tower case must fail before the helper is wired into snapshots and pass after it. Snapshot construction must keep returning copy-safe data through `RunController.getSnapshot`.

Frontend acceptance: In the browser, build a basic tower, select the occupied tile, and observe the selected-tile panel showing the tower type and stats instead of only `Blocked by tower`. With a nearby boost tower, the selected damage tower's displayed fire rate must be higher than the default. Selecting an empty buildable tile must still show the tower picker and build button. Selecting a non-buildable empty tile must still communicate that it cannot be built on.

Visual acceptance: Compare before and after screenshots at desktop, narrow desktop or tablet, and mobile sizes. Apply the `DESIGN.md` quality bar: panel spacing and alignment should feel intentional, text must not overlap or clip, button groups must not crowd panel borders, disabled states must still read as controls, and the board must remain the primary visual object.

Documentation acceptance: `PRODUCT.md` and `ARCHITECTURE.md` match the implemented current behavior and public snapshot contract. `README.md` has no stale HUD description. No document should claim historical tower counters, upgrades, status effects, or kills are implemented by this feature.

Final acceptance: `npm run validate` passes, after screenshots and video exist, this ExecPlan records the artifact paths, and `git status` shows only intentional tracked changes plus plan-local visual artifacts.

## Idempotence and Recovery

The code changes are additive to the snapshot contract and selection UI. Validation commands are safe to repeat. Browser artifact capture can be repeated into the same plan directories if the first capture misses the occupied-tile state or reveals a layout problem.

If the shared effective-fire-rate helper causes a circular import, place it in a small backend helper module under `src/backend/game/` or `src/backend/simulation/` that depends only on math helpers and `TowerState` types. Do not import `Simulation` from `snapshot.ts`.

If the occupied-tile panel becomes cramped on mobile, shorten labels in the compact stat grid rather than adding another panel or hiding key requested stats. The required stats are tower type, range, actual fire rate, and damage when applicable.

## Artifacts and Notes

GitHub issue #23 title: `[feat] [ui] show tower info when clicking on an existing tower`. The issue asks for tower type, tower stats such as range, actual boosted fire rate, and damage, with future lifetime counters explicitly left for a later feature.

Baseline visual evidence captured before frontend-visible edits:

    plans/09-tower-info-on-selection/screenshots/before-implementation-1.png
    plans/09-tower-info-on-selection/screenshots/before-implementation-2.png
    plans/09-tower-info-on-selection/screenshots/before-implementation-3.png
    plans/09-tower-info-on-selection/videos/before-implementation-1.webm

After-implementation visual evidence:

    plans/09-tower-info-on-selection/screenshots/after-implementation-1.png
    plans/09-tower-info-on-selection/screenshots/after-implementation-2.png
    plans/09-tower-info-on-selection/screenshots/after-implementation-3.png
    plans/09-tower-info-on-selection/screenshots/after-implementation-4.png
    plans/09-tower-info-on-selection/videos/after-implementation-1.webm

Validation transcript summary:

    npm run validate
    Test Files  2 passed (2)
    Tests  40 passed (40)
    vite build completed successfully

Change note: This plan was created before implementation to lock the snapshot-driven approach, artifact requirements, and out-of-scope historical counters. The reason is to make issue #23 restartable from the repository without relying on chat context.

Change note: This plan was updated after baseline capture to record the exact before artifact paths and the observed baseline problem. The reason is to preserve visual evidence required by `PLANS.md` before frontend-visible code changes begin.

Change note: This plan was updated after implementation to record completed progress, validation, after artifact paths, and visual comparison notes. The reason is to keep the living plan accurate for future contributors.

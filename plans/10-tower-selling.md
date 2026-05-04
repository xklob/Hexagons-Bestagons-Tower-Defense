# Add tower selling

This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds.

This plan follows `PLANS.md` in the repository root. Save this file at `plans/10-tower-selling.md`.

## Purpose / Big Picture

EDHB currently lets a player build towers and inspect placed towers, but a mistaken placement is permanent for the rest of the run. After this change, a player can click an occupied tower tile in the Pixi canvas HUD, sell that tower from the same selected-tower panel, receive half of the tower's original cost rounded down, and immediately reopen that tile for pathing and future builds. The behavior is visible by building a tower, selecting that tower, pressing the new sell button, and seeing money increase, the tower disappear, the tile become buildable again, and active enemies reroute through the reopened board when that path is best.

GitHub issue #24 is `[feat] Add ability to sell towers` at `https://github.com/xklob/EDHB/issues/24`. The issue body only says "See title.", so the concrete product rules in this plan come from the implementation planning discussion recorded below.

## Progress

- [x] (2026-05-04T02:35Z) Verified the worktree is clean on `master`, read `PLANS.md`, `CODESTYLE.md`, `DESIGN.md`, the current backend command model, the tower snapshot contract, the selected-tower Pixi HUD, and issue #24.
- [x] (2026-05-04T02:35Z) Created this ExecPlan with the chosen refund, timing, reroute, documentation, visual evidence, and validation requirements.
- [x] (2026-05-04T02:42Z) Captured and inspected baseline desktop, narrow desktop, and mobile screenshots plus a desktop workflow video from the unchanged app before editing frontend-visible code.
- [x] (2026-05-04T02:45Z) Added backend sell command types, notices, refund helper, simulation behavior, snapshot refund field, public type exports, and tests.
- [x] (2026-05-04T02:46Z) Added the Pixi selected-tower sell control, snapshot-driven refund display, terminal-state disabling, and frontend notice copy.
- [x] (2026-05-04T02:47Z) Updated `PRODUCT.md`, `ARCHITECTURE.md`, and `README.md` for current sell behavior and command flow.
- [x] (2026-05-04T02:51Z) Ran final validation, captured after screenshots and videos, compared artifacts, and recorded outcomes.

## Surprises & Discoveries

- Observation: Issue #24 is intentionally sparse and has no comments.
  Evidence: `gh issue view 24 --repo xklob/EDHB --json number,title,state,body,comments,url` returned the title `[feat] Add ability to sell towers`, body `See title.`, and an empty comments array.

- Observation: The current frontend already has an occupied-tower inspection panel from `plans/09-tower-info-on-selection.md`, which is the right place to attach the sell action.
  Evidence: `src/frontend/main.ts` contains `drawPlacedTowerPanel`, `getSelectedPlacedTower`, and control visibility that hides the build button and tower picker while an occupied tile is selected.

- Observation: The baseline occupied-tower panel has empty room below placed tower stats on desktop, narrow desktop, and mobile, so adding one focused sell control should fit without adding another panel.
  Evidence: `plans/10-tower-selling/screenshots/before-implementation-1.png`, `before-implementation-2.png`, and `before-implementation-3.png` all show the occupied Basic Tower panel with no sell control and unused lower panel space.

- Observation: The first baseline video attempt failed during encoding, but retrying with separate `record start`, interaction, and `record stop` commands worked.
  Evidence: The successful baseline video exists at `plans/10-tower-selling/videos/before-implementation-1.webm`.

- Observation: The default spiral map sale demonstrates the button, refund, and buildable-tile return, but it does not visibly prove path reopening because the selected default tile is not on the current spiral path. A square-map after video was added to show the sold tile rejoining the visible path.
  Evidence: `plans/10-tower-selling/screenshots/after-implementation-4.png` shows money increasing after a default-map sale, and `plans/10-tower-selling/screenshots/after-implementation-5.png` shows square-map pathing through the sold tile after sale.

## Decision Log

- Decision: Selling a tower refunds `50%` of that tower's original cost, rounded down.
  Rationale: The user selected this policy during planning. It keeps selling useful for correcting placements while making repeated repositioning economically meaningful.
  Date/Author: 2026-05-04 / Codex and user.

- Decision: Selling is allowed when the run status is `ready` or `running`, and rejected after terminal `won` or `lost` states.
  Rationale: The user selected active-run selling. Allowing sell before and during waves supports normal tower-defense play. Terminal runs should remain stable history rather than editable outcomes.
  Date/Author: 2026-05-04 / Codex and user.

- Decision: Selling immediately reroutes active enemies from their current tiles.
  Rationale: The user selected immediate rerouting. This makes the newly opened path matter during the same active run and mirrors the existing build behavior, which reroutes enemies after a valid board-blocking change.
  Date/Author: 2026-05-04 / Codex and user.

- Decision: Already-fired projectiles and combat effects remain alive after their source tower is sold.
  Rationale: Projectiles and effects are already independent snapshot entities. Removing them would add extra cleanup behavior unrelated to selling the tower body and would make a sell command retroactively cancel shots that have already entered the ordered simulation pipeline.
  Date/Author: 2026-05-04 / Codex.

## Outcomes & Retrospective

Implemented and validated. EDHB now supports `sellTower` through the public command boundary. Selling is allowed during `ready` and `running` states, rejects terminal runs, refunds half of the tower's original cost rounded down, frees the tile, recomputes the board path, and reroutes active enemies from their current tiles. `TowerSnapshot` now includes `sellRefund`, and the Pixi occupied-tower panel shows that refund plus a `Sell +N` button. After selling, the selected tile remains selected and naturally returns to the empty build panel.

Validation passed with `npm run validate`, including 44 Vitest tests across 2 files, package build, and frontend build. Browser evidence was captured before and after implementation across desktop, narrow desktop, and mobile viewports. Additional after evidence on a square map shows the sold tile rejoining the visible path after the tower is removed.

## Context and Orientation

The public gameplay boundary is `RunController.enqueueCommand`, `RunController.tick`, and `RunController.getSnapshot` in `src/backend/game/RunController.ts`. Callers do not mutate `GameState` directly. They enqueue `GameCommand` values, the simulation applies those commands at the start of a tick, and snapshots expose read-only state for tests and the Pixi frontend.

The command and snapshot types live in `src/backend/game/types.ts`. The command union is `BuildTowerCommand | StartRunCommand | SellTowerCommand`. `BuildTowerCommand` names a tile and an optional tower type. `StartRunCommand` starts the authored wave sequence. `SellTowerCommand` names a tile containing a tower to remove. `SimulationNoticeCode` covers rejected builds, repeated run starts, and rejected sell commands. A "notice" is a structured machine-readable code emitted by the backend; human-facing message text belongs in the frontend, not in simulation state.

The ordered simulation lives in `src/backend/simulation/Simulation.ts`. At the top of every tick, it clears notices and applies queued commands. Building a tower validates the selected tile, spends money, blocks the board tile with a tower id, recomputes the future spawn path, and reroutes active enemies from their current tiles. Selling should be implemented beside that command path so the command remains deterministic and testable.

Static tower costs live in `src/backend/game/content.ts`, placed tower snapshots are assembled in `src/backend/game/snapshot.ts`, and the half-cost refund calculation lives in `src/backend/game/towerEconomy.ts`. `TowerSnapshot` exposes placed tower stats for inspection plus `sellRefund`, so the frontend does not hard-code costs or refund rules.

The Pixi frontend lives in `src/frontend/main.ts`. It creates a `RunController`, renders from `RunSnapshot`, and sends commands through `enqueueAndStep`. The selected-tile panel has two modes: empty tiles show tower catalog stats and a Build Tower button, while occupied tiles call `drawPlacedTowerPanel` and show placed-tower stats. Selling should extend the occupied-tower mode with a separate sell button. After a successful sell, keep the same tile selected so the panel naturally updates to the empty-tile build state on the next snapshot.

The root control documents matter for this work. `PRODUCT.md` must describe the current ability to sell towers, the half-cost refund, and the Pixi workflow. `ARCHITECTURE.md` must describe the new command and path/reroute behavior. `README.md` should mention `sellTower` in current capabilities and the public API. `ROADMAP.md` does not need a priority change because selling is an incremental current-feature addition. `DESIGN.md` and `CODESTYLE.md` guide validation and comments but should not change unless implementation reveals stale durable guidance.

`CODESTYLE.md` requires TypeScript ESM imports, explicit public boundary types, file header comments, documentation comments above interfaces/classes/functions/methods, and inline comments for non-obvious domain rules or mutable state transitions. Tests follow the same commenting standards. `DESIGN.md` requires a professional UX quality pass across desktop, narrow desktop or tablet, and mobile viewports for frontend-visible changes.

## Plan of Work

First, capture baseline visual evidence before editing `src/frontend/main.ts` or other frontend-visible behavior. Start the unchanged app with `npm run dev -- --host 127.0.0.1`, use `agent-browser`, and save screenshots to `plans/10-tower-selling/screenshots/before-implementation-1.png`, `before-implementation-2.png`, and `before-implementation-3.png` across desktop, narrow desktop or tablet, and mobile viewports. Save a workflow video to `plans/10-tower-selling/videos/before-implementation-1.webm` showing the current build and occupied-tower inspection behavior without a sell action.

Then add the backend command. In `src/backend/game/types.ts`, define `SellTowerCommand` with `type: "sellTower"`, `tileId`, and optional `commandId`, add it to `GameCommand`, and add notice codes `sellRejectedInvalidTile`, `sellRejectedNoTower`, and `sellRejectedRunTerminal`. Extend `TowerSnapshot` with `sellRefund: number`. In a backend helper, either `src/backend/game/towerEconomy.ts` or the existing stat helper if it remains clear, define a named function such as `calculateTowerSellRefund(cost: number): number` that returns `Math.floor(cost * 0.5)`. The helper must be used by both snapshot construction and simulation selling.

Implement selling in `src/backend/simulation/Simulation.ts`. Dispatch `sellTower` in `applyCommand`. The sell handler should reject terminal runs, invalid tiles, and tiles without a matching placed tower. On success, find the placed tower by `tile.blockedByTowerId`, refund `calculateTowerSellRefund(getTowerDefinition(tower.towerType).cost)`, remove the tower from `state.towers`, clear `tile.blockedByTowerId`, recompute `state.board.currentPath` from entrance to goal, increment `state.board.pathVersion`, and reroute every active enemy from its current tile to the goal. Because removing a tower cannot make pathing worse, an empty path would indicate corrupted state; handle that defensively by keeping state consistent and pushing an existing path-related notice only if needed during implementation. Do not remove projectiles or combat effects.

Add tests in `tests/simulation.test.ts` that drive public `RunController` commands. Cover a normal sell refund and unblocked tile, rejection for invalid and empty tiles, rejection after terminal status, immediate active-enemy rerouting after a tile is reopened, and snapshot `sellRefund` values for at least one placed tower. The new tests should prove behavior through snapshots rather than direct state mutation wherever practical.

Update `src/frontend/main.ts` after backend tests pass. Add a persistent `sellButton` with a width that fits the selected-tower panel, add it to `hudControlLayer`, and wire it to a `sellSelectedTower` handler that enqueues `{ type: "sellTower", tileId, commandId }` only when `getSelectedPlacedTower()` exists and the current status is not terminal. In `drawPlacedTowerPanel`, add visible copy such as `Refund N` or include the refund in the sell button label. In `updateHudControls`, show and enable the sell button only in occupied-tower mode while the run is `ready` or `running`; hide it in setup-empty mode and terminal states. Add frontend notice text for the new simulation notices.

Update documentation after behavior is implemented. `PRODUCT.md` should describe selling in current capabilities, damage/economy, snapshots, and Pixi workflows. `ARCHITECTURE.md` should mention `sellTower` in command flow, add a short sell-and-reroute flow, and mention `sellRefund` as a backend-owned snapshot value. `README.md` should include `sellTower` in capabilities and a short public API example. Do not claim upgrades, drag-to-move towers, undo, or full-cost refunds exist.

Finally, run validation and capture after evidence. Use `npm run validate` as the final command. Restart or reuse the dev server, capture after screenshots at the same viewports under `plans/10-tower-selling/screenshots/after-implementation-1.png` through `after-implementation-3.png`, capture additional desktop sale screenshots when useful, and record workflow videos showing build, sell, refund, and reopened path behavior. Compare before and after images for spacing, text fit, button alignment, and interaction quality. Update this ExecPlan's progress, discoveries, outcomes, artifact paths, and validation transcript before calling the work complete.

## Concrete Steps

Run commands from `/home/caleb/EDHB`.

Before frontend-visible edits:

    agent-browser skills get core
    mkdir -p plans/10-tower-selling/screenshots plans/10-tower-selling/videos
    npm run dev -- --host 127.0.0.1
    agent-browser open http://127.0.0.1:5173/
    agent-browser screenshot plans/10-tower-selling/screenshots/before-implementation-1.png
    agent-browser screenshot plans/10-tower-selling/screenshots/before-implementation-2.png
    agent-browser screenshot plans/10-tower-selling/screenshots/before-implementation-3.png
    agent-browser record start plans/10-tower-selling/videos/before-implementation-1.webm
    agent-browser record stop

During backend implementation:

    npm test -- --run tests/simulation.test.ts
    npm run typecheck

During frontend implementation:

    npm run build:frontend

Final validation:

    npm run validate

Expected final validation should show typecheck succeeding, both Vitest test files passing, the package build completing, and the frontend build completing.

## Validation and Acceptance

Backend acceptance is demonstrated by Vitest tests. A normal sell sequence must build a basic tower, reduce money from `100` to `90`, sell that tower, raise money to `95`, remove the tower from `snapshot.towers`, and make the tile's snapshot `blocked` value false. Rejection tests must show structured notices with the correct command id and tile id for invalid tile, no tower, and terminal run cases. A reroute test must show that after a tower that blocked the direct route is sold, `snapshot.board.currentPath` and an active enemy route include the reopened tile when that is the valid shortest path.

Snapshot acceptance requires a placed tower snapshot to include `sellRefund`, populated from backend content and refund policy. The frontend must use this snapshot field for display and button text; it must not calculate refunds from a duplicated frontend constant.

Frontend acceptance is demonstrated in the browser. Build a tower, select the occupied tile, and observe a sell button in the placed-tower panel with the correct refund. Press the button and observe money increase by half the original tower cost rounded down, the tower disappear, the selected tile become available for building, and the build controls return for that tile. While a wave is running, selling a tower must still work and active pathing must visibly update when the opened tile changes the route. After a terminal win or loss, the sell button must be disabled or hidden and a direct sell command must be rejected by backend tests.

Visual acceptance requires direct comparison of before and after desktop, narrow desktop or tablet, and mobile screenshots. Apply the `DESIGN.md` quality bar: the selected-tower panel must not clip or overlap text, the sell button must have intentional padding and alignment, button groups must not crowd panel borders, disabled states must still read as controls, the board remains the primary visual object, and repeated gaps remain consistent.

Documentation acceptance requires `PRODUCT.md`, `ARCHITECTURE.md`, and `README.md` to match implemented behavior. They must say that selling refunds `50%` rounded down and immediately reroutes active enemies, and they must not describe full refunds, undo, upgrades, or persistence.

Final acceptance requires `npm run validate` to pass, before and after screenshots and videos to exist at the paths listed in this plan, this ExecPlan to be updated with outcomes and evidence, and `git status` to show only intentional changes.

## Idempotence and Recovery

All validation commands are safe to repeat. Browser screenshots and videos can be overwritten if an early capture misses the sell workflow or exposes a layout issue. The backend sell command is additive to the public command union, so existing build and start flows should keep passing throughout implementation.

If a focused test command using Vitest flags behaves unexpectedly, fall back to plain `npm test` because this repository uses Vitest rather than Jest. If `agent-browser` cannot connect to the app, run `agent-browser doctor --offline --quick`, verify the Vite dev server is still running, and reopen `http://127.0.0.1:5173/`.

If rerouting after sell reveals an empty future path, treat it as an invariant problem because removing a tower should not reduce reachability. Add a focused test before changing course, record the finding in `Surprises & Discoveries`, and prefer a defensive no-crash path over silently leaving board and tower state inconsistent.

## Artifacts and Notes

Baseline evidence paths:

    plans/10-tower-selling/screenshots/before-implementation-1.png
    plans/10-tower-selling/screenshots/before-implementation-2.png
    plans/10-tower-selling/screenshots/before-implementation-3.png
    plans/10-tower-selling/videos/before-implementation-1.webm

Baseline evidence was captured from the unchanged app before frontend-visible edits. The desktop capture shows an active wave and occupied tower inspection state, while the narrow desktop and mobile captures show the same occupied Basic Tower panel without any sell action.

After-implementation evidence paths:

    plans/10-tower-selling/screenshots/after-implementation-1.png
    plans/10-tower-selling/screenshots/after-implementation-2.png
    plans/10-tower-selling/screenshots/after-implementation-3.png
    plans/10-tower-selling/screenshots/after-implementation-4.png
    plans/10-tower-selling/screenshots/after-implementation-5.png
    plans/10-tower-selling/videos/after-implementation-1.webm
    plans/10-tower-selling/videos/after-implementation-2.webm

Change note: This plan was created before implementation to lock the command boundary, refund policy, reroute behavior, visual evidence requirements, and root-document updates. The reason is to make the feature restartable without relying on chat context.

Change note: This plan was updated after baseline capture to record completed evidence paths and the observed lack of a sell action in the occupied-tower panel. The reason is to preserve the required before state before implementation edits begin.

Validation transcript summary:

    npm run validate
    Test Files  2 passed (2)
    Tests  44 passed (44)
    vite build completed successfully

Visual comparison summary: The after screenshots show the new `Sell +5` control centered in the occupied-tower panel with adequate padding on desktop, narrow desktop, and mobile. The mobile compact stat row remains readable, no panel text overlaps or clips, and the sell button returns to the build panel after sale. The square-map after screenshot confirms the reopened tile is buildable and part of the visible route after sale.

Change note: This plan was updated after implementation to record completed backend, frontend, documentation, validation, and visual evidence. The reason is to keep the living plan accurate for future contributors.

Change note: This plan was updated after final review to replace pre-implementation context statements with the implemented command and snapshot shape. The reason is to keep the plan self-contained and truthful after completion.

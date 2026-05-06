# Add tower targeting modes

This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds.

This plan follows `PLANS.md`. It is saved at `plans/16-tower-targeting-modes.md` with the sequence number in the filename only.

## Purpose / Big Picture

Players currently cannot influence which enemy a tower attacks. Every attacking tower chooses the active enemy in range that is farthest along its route toward the goal. After this change, each placed attacking tower can choose among targeting modes such as nearest, strongest, weakest, and enemy-type priority. The Pixi starter will expose those controls on the selected placed-tower panel, including an in-canvas enemy-type reorder UI for the enemy-priority mode. The backend remains authoritative: the frontend only sends public commands and renders snapshot state.

## Progress

- [x] (2026-05-06T02:16:33Z) Created this ExecPlan from GitHub issue #35 and the confirmed scope: per-tower custom priority order, in-canvas priority reorder UI, issue-order default enemy priority, and shield-aware weakest/strongest.
- [x] (2026-05-06T02:19:20Z) Captured baseline browser screenshots and video before editing frontend-visible code.
- [x] (2026-05-06T02:25:18Z) Implemented backend target mode state, commands, targeting behavior, snapshots, and simulation tests; `npm test -- tests/simulation.test.ts` passed with 51 tests.
- [x] (2026-05-06T02:30:08Z) Implemented Pixi HUD controls for target mode cycling and enemy-priority reordering; `npm run typecheck` and focused frontend/simulation tests passed.
- [x] (2026-05-06T02:32:30Z) Updated `README.md`, `PRODUCT.md`, and `ARCHITECTURE.md` for the new current behavior and architecture boundary.
- [x] (2026-05-06T02:38:18Z) Ran full validation, line-count review, after screenshots, and after video capture.
- [x] (2026-05-06T02:41:07Z) Published draft PR #44 for issue #35.

## Surprises & Discoveries

- Observation: A direct targeting test using `Simulation.tick(..., 0)` did not keep the created projectile because projectile movement treats a zero live time as an expired segment.
  Evidence: The first targeted test run failed with "Expected targeting test tower to fire a projectile." Changing the helper to tick `0.01` seconds left the projectile alive and the focused suite passed.

- Observation: The first after-video recording attempt failed during `agent-browser record stop`.
  Evidence: The CLI reported an ffmpeg failure and no saved after video. A shorter stable-state recording saved successfully to `plans/16-tower-targeting-modes/videos/after-implementation-1.webm`.

## Decision Log

- Decision: New towers use `farthestAlongPath` as the default target mode.
  Rationale: It preserves current behavior for existing tests, scenarios, and frontend play while making targeting additive.
  Date/Author: 2026-05-06 / Codex, based on user-approved plan.

- Decision: Enemy-type priority order is per placed tower and defaults to `drone`, `fast`, `support`, `shielded`, `boss`.
  Rationale: The user chose custom per-tower ordering and the issue-order default.
  Date/Author: 2026-05-06 / Codex, based on user answers.

- Decision: Weakest and strongest compare current durability, defined as health plus innate shield HP plus currently active support-bonus shield HP.
  Rationale: This matches the user's choice and makes targeting care about the shield mechanics already visible in snapshots.
  Date/Author: 2026-05-06 / Codex, based on user answers.

- Decision: Enemy-priority editing will be an in-canvas HUD reorder UI, not a browser prompt.
  Rationale: The user explicitly chose a canvas reorder UI.
  Date/Author: 2026-05-06 / Codex, based on user answers.

- Decision: When a tower is in enemy-type priority mode, the selected-tower panel shows the priority reorder controls instead of the detailed stat grid.
  Rationale: The existing selected-tower panel is compact on desktop and mobile. Preserving upgrade/sell controls, target-mode state, selected enemy type, and five reorderable priority buttons is more important than showing all attack stat rows at the same time. The non-priority modes still show the stat grid.
  Date/Author: 2026-05-06 / Codex.

## Outcomes & Retrospective

- Implemented per-tower target modes and per-tower enemy-type priority order for attacking towers. The backend command/snapshot contract is public through `src/index.ts`, combat selection is isolated in `src/backend/simulation/targeting.ts`, the Pixi selected-tower panel can cycle modes and reorder priority, and boost towers do not expose targeting controls. Validation, visual evidence, and draft PR publication are complete.

## Context and Orientation

The public simulation boundary is `RunController.enqueueCommand`, `RunController.tick`, and `RunController.getSnapshot`. Callers submit `GameCommand` values, the ordered simulation mutates `GameState`, and snapshots expose read-only state to tests and the Pixi frontend.

Target selection currently lives inside `src/backend/simulation/combat.ts` as a private helper named `findBestTarget`. It scans active enemies in tower range and chooses the enemy with the highest `routeIndex`. A route is the tile-id path an enemy follows from its current location to the goal; `routeIndex` is the next route tile the enemy is moving toward. This is only a progress proxy, but it is the existing rule and should remain the default.

Placed tower state is defined in `src/backend/game/types.ts` as `TowerState`. Public tower snapshots are built in `src/backend/game/snapshot.ts` as `TowerSnapshot`. Tower build, sell, and upgrade commands are dispatched in `src/backend/simulation/towerCommands.ts`. The frontend coordinator in `src/frontend/gameApp.ts` owns selected tile state and sends public commands through `RunController`. HUD text is drawn in `src/frontend/hudRenderer.ts`; persistent `@pixi/ui` buttons live in `src/frontend/hudControls.ts`; pure labels and stat rows live in `src/frontend/hudFormatters.ts`.

Root control documents constrain this work. `PRODUCT.md` must describe current user-visible targeting behavior after implementation. `ARCHITECTURE.md` must describe the new command and targeting boundary. `DESIGN.md` requires a board-first, compact, professional canvas HUD with deliberate spacing, readable text, and responsive desktop/mobile behavior. `CODESTYLE.md` requires file headers, comments for classes/interfaces/functions, explicit public boundary types, tests for new behavior, `npm run validate`, and a final line-count review. Hand-written non-test code files should stay below 600 lines; tests may exceed that when it keeps related behavior coverage readable.

## Plan of Work

First, capture before screenshots and a short before video from the unchanged app. Start `npm run dev`, open the Vite URL with `agent-browser`, build and select an attacking tower, then capture desktop, narrow desktop, and mobile viewports under `plans/16-tower-targeting-modes/screenshots/` and `plans/16-tower-targeting-modes/videos/`. Record exact artifact paths in this plan.

Next, add backend targeting data. In `src/backend/game/types.ts`, define `TowerTargetMode`, `TowerTargetingState`, and a constant-compatible enemy priority order type using existing `EnemyTypeId`. Add `targeting: TowerTargetingState | null` to `TowerState`, with `null` for boost towers. Add snapshot fields on `TowerSnapshot` so renderers can read the current mode and order. Add `SetTowerTargetModeCommand` and `SetTowerTargetPriorityOrderCommand` to `GameCommand`, plus notice codes for missing tower, boost tower, terminal run, and invalid priority order.

Then, move target-picking rules out of the large combat module into a small backend helper such as `src/backend/simulation/targeting.ts`. That helper should accept a tower and the current enemy list, filter to active in-range enemies, and apply the tower's mode. Tie-breaks must be deterministic: preserve enemy array order when the compared score is equal. For path modes, `farthestAlongPath` chooses the highest `routeIndex` and `earliestAlongPath` chooses the lowest. For distance modes, compare squared distance from tower to enemy. For weakest/strongest, compare health plus innate shield plus currently active support shield from `getActiveSupportShieldTotals`. For `enemyTypePriority`, compare the tower's priority order index, then preserve scan order for equal enemy types.

Next, extend command handling in `src/backend/simulation/towerCommands.ts`. Builds should initialize targeting for attacking towers and set boost targeting to `null`. Mode and priority-order commands should mutate only the selected tower's targeting state. They should not change board pathing, enemy routes, cooldowns, economy, already-fired projectiles, or combat effects. Invalid priority orders must contain each current `EnemyTypeId` exactly once.

After backend tests pass, add the Pixi HUD controls. The selected occupied-tower panel should show targeting controls only for attacking towers. Add a compact target-mode button that cycles through modes, and when the selected mode is `enemyTypePriority`, show five enemy-type buttons plus up/down controls or equivalent in-canvas controls to reorder the selected tower's priority. Keep all UI state frontend-only except the commands that commit mode/order to the backend. On compact layouts, preserve readable text, do not overlap upgrade/sell actions, and avoid crowding panel edges.

Finally, update docs, validation, and artifacts. `PRODUCT.md` should mention tower targeting modes and the frontend controls. `ARCHITECTURE.md` should mention the targeting helper and command flow. `README.md` should mention the player-visible capability if its feature summary would otherwise be stale. Run `npm run validate`, run the line-count review command from `CODESTYLE.md`, capture after screenshots/video at the same viewports and interaction points, compare before/after artifacts, and update this plan's outcomes.

## Concrete Steps

Run commands from `/home/caleb/EDHB`.

Baseline:

    npm run dev
    agent-browser open http://127.0.0.1:<vite-port>/
    agent-browser record start plans/16-tower-targeting-modes/videos/before-implementation-1.webm
    agent-browser screenshot plans/16-tower-targeting-modes/screenshots/before-implementation-1.png
    agent-browser screenshot plans/16-tower-targeting-modes/screenshots/before-implementation-2.png
    agent-browser screenshot plans/16-tower-targeting-modes/screenshots/before-implementation-3.png
    agent-browser record stop

Implementation:

    Edit backend types, targeting helper, command handling, snapshots, frontend HUD code, tests, and root docs as described in Plan of Work.

Validation:

    npm run validate
    { rg --files src dev -g '*.ts' -g '*.tsx' -g '*.js' -g '*.jsx' -g '*.css' -g '*.html'; printf '%s\n' index.html vite.config.ts vitest.config.ts; } | sort -u | xargs wc -l | sort -nr

After screenshots and PR:

    npm run dev
    agent-browser open http://127.0.0.1:<vite-port>/
    agent-browser record start plans/16-tower-targeting-modes/videos/after-implementation-1.webm
    agent-browser screenshot plans/16-tower-targeting-modes/screenshots/after-implementation-1.png
    agent-browser screenshot plans/16-tower-targeting-modes/screenshots/after-implementation-2.png
    agent-browser screenshot plans/16-tower-targeting-modes/screenshots/after-implementation-3.png
    agent-browser record stop
    git status --short
    git add <intended files>
    git commit -m "Add tower targeting modes"
    git push -u origin codex/tower-targeting-modes

## Validation and Acceptance

Backend acceptance requires targeted tests proving each mode chooses the expected enemy, weakest and strongest include shields, priority-order mode follows the tower's stored order, invalid priority orders are rejected, boost towers cannot receive targeting settings, terminal runs reject targeting changes, and snapshots expose copy-safe targeting state. Deterministic replay tests must remain stable.

Frontend acceptance requires a human-visible workflow in the Pixi starter: start a run, build an attacking tower, select it, cycle its target mode, switch to enemy-type priority, reorder enemy types inside the canvas UI, and see the selected tower panel update from snapshots. Selecting a boost tower should not show targeting controls. Desktop, narrow desktop, and mobile screenshots must show no incoherent overlap, clipping, unreadable text, flush-to-border controls, or awkward button crowding.

Repository acceptance requires `npm run validate` to pass, root docs to match the implemented behavior, this ExecPlan to list the before/after artifacts, and the code-file line-count review to be recorded. If the line-count review finds a hand-written non-test code file over 600 lines or a changed non-test file close enough to the limit that maintainability is at risk, record a concrete refactor recommendation and ask for user approval before implementing that follow-up.

## Idempotence and Recovery

The commands are additive and safe to rerun. If the Vite dev server is already running, reuse its printed URL or start on another available port. If browser capture fails because Chrome or agent-browser is unavailable, run `agent-browser doctor --offline --quick`, record the blocker in Surprises & Discoveries, and still run `npm run validate`. If tests fail, fix the implementation before proceeding to after screenshots or PR publication. Do not reset or discard unrelated user changes.

## Artifacts and Notes

- Before screenshots:
  - `plans/16-tower-targeting-modes/screenshots/before-implementation-1.png` at 1440x900 with a selected placed basic tower.
  - `plans/16-tower-targeting-modes/screenshots/before-implementation-2.png` at 900x760 with the same selected tower state.
  - `plans/16-tower-targeting-modes/screenshots/before-implementation-3.png` at 390x844 with the same selected tower state.
- Before videos:
  - `plans/16-tower-targeting-modes/videos/before-implementation-1.webm`.
- After screenshots:
  - `plans/16-tower-targeting-modes/screenshots/after-implementation-1.png` at 1440x900 with priority mode and reordered enemy types.
  - `plans/16-tower-targeting-modes/screenshots/after-implementation-2.png` at 900x760 with priority mode and reordered enemy types.
  - `plans/16-tower-targeting-modes/screenshots/after-implementation-3.png` at 390x844 with priority mode and reordered enemy types.
  - `plans/16-tower-targeting-modes/screenshots/after-implementation-4.png` at 1440x900 with a selected boost tower showing no targeting controls.
- After videos:
  - `plans/16-tower-targeting-modes/videos/after-implementation-1.webm`.
- Validation:
  - `npm run validate` passed: 5 Vitest files, 77 tests, package build, and frontend build.
  - Line-count review found no hand-written non-test code file over 600 lines. The nearest file is `src/backend/game/types.ts` at 566 lines; no split is implemented in this PR. A future type split, likely moving command and snapshot shapes into focused type modules, should be considered before the next large public API expansion.
- GitHub issue: https://github.com/xklob/EDHB/issues/35
- Draft PR: https://github.com/xklob/EDHB/pull/44

## Interfaces and Dependencies

No new npm dependency is planned. The implementation uses existing TypeScript, Pixi.js, `@pixi/ui`, Vitest, and agent-browser tooling.

At completion, the public type surface in `src/backend/game/types.ts` must include:

    export type TowerTargetMode =
      | "farthestAlongPath"
      | "earliestAlongPath"
      | "nearestToTower"
      | "farthestFromTower"
      | "weakest"
      | "strongest"
      | "enemyTypePriority";

    export interface TowerTargetingState {
      mode: TowerTargetMode;
      enemyTypePriority: EnemyTypeId[];
    }

    export interface SetTowerTargetModeCommand {
      type: "setTowerTargetMode";
      towerId: EntityId;
      mode: TowerTargetMode;
      commandId?: string;
    }

    export interface SetTowerTargetPriorityOrderCommand {
      type: "setTowerTargetPriorityOrder";
      towerId: EntityId;
      enemyTypePriority: EnemyTypeId[];
      commandId?: string;
    }

`TowerSnapshot` must expose `targeting: TowerTargetingState | null`. Frontend code must use that snapshot field and submit the new commands through `RunController.enqueueCommand`; it must not import mutable simulation systems or duplicate enemy stats.

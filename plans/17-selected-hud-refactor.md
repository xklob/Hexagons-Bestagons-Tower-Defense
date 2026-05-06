# Refactor selected-tile HUD layout

This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds.

This plan follows `PLANS.md`. It is saved at `plans/17-selected-hud-refactor.md` with the sequence number in the filename only.

## Purpose / Big Picture

The Pixi starter currently uses one right-side selected-tile panel for too many jobs: tile identity, tower picking, tower stats, targeting mode changes, enemy-type priority editing, upgrades, and selling. The panel is especially cramped when a tower uses enemy-type priority mode, where the UI has to hide the stat grid to make the priority controls fit. After this change, the selected tile and selected tower HUD will be split into clearer panels so players can inspect stats, choose actions, change target mode from a dropdown-style selector, and reorder enemy-type priority from a ranked list without text and controls fighting for the same space.

The behavior remains frontend-only. The backend simulation still owns targeting rules, tower stats, upgrades, selling, and command validation. The browser continues to read `RunSnapshot` data and submit public commands through `RunController`.

## Progress

- [x] (2026-05-06T04:32:00Z) Confirmed issue #45 scope, verified blocker issue #46 is closed, and locked approved UX decisions: split panels, dropdown target-mode selector, and ranked enemy-priority list.
- [x] (2026-05-06T04:33:00Z) Created branch `codex/selected-hud-refactor` and this ExecPlan before frontend code edits.
- [x] (2026-05-06T04:39:00Z) Captured baseline screenshots and video from the unchanged frontend.
- [x] (2026-05-06T04:52:00Z) Implemented split selected HUD metrics, rendering, controls, and hit areas.
- [x] (2026-05-06T04:53:00Z) Added focused helper tests and updated relevant root control docs.
- [x] (2026-05-06T05:10:00Z) Ran final `npm run validate` and the code-file line-count review after visual fixes.
- [x] (2026-05-06T05:10:00Z) Captured after screenshots/video, ran the screenshot UX review, and fixed blocking findings.
- [ ] Publish a draft PR for issue #45.

## Surprises & Discoveries

- Observation: Resizing an already-open `agent-browser` session while recording produced screenshots with compact/narrow layout drawn inside a desktop-sized `1440x900` image.
  Evidence: `file` reported the first replacement targets as `1440 x 900` even after `set viewport 900 760` and `set viewport 390 844`. Reopening fresh browser sessions with the viewport set before page load produced true `900 x 760` and `390 x 844` baseline files.
- Observation: The first after screenshots caught three visible HUD regressions before publication: selected tower catalog stats used too-tight desktop row spacing, compact placed-tower stats collided with the upgrade preview, and the dropdown menu background initially made option text too faint.
  Evidence: Visual inspection of `after-selected-tile-desktop.png`, `/tmp/edhb-after-placed-default.png`, `/tmp/edhb-after-dropdown-open-1.png`, and `after-priority-mobile.png` before fixes.
  Resolution: Increased desktop stat-grid spacing for the selected tower catalog, compressed compact placed-tower header copy into one summary line, reduced dense-row button padding, and tuned the Select open-menu layer plus visible item count.

## Decision Log

- Decision: Split selected tile/tower UI into separate info/stats and action/targeting panels instead of keeping a single larger panel.
  Rationale: The current single panel has to hide tower stats in enemy-type priority mode. Splitting responsibilities keeps the right rail readable and gives targeting controls room without making gameplay rules more complex.
  Date/Author: 2026-05-06 / Caleb and Codex.

- Decision: Use a dropdown-style target mode selector rather than seven always-visible target mode buttons.
  Rationale: Issue #45 explicitly called out button-and-text clutter and asked to consider dropdowns or other input types. The existing dependency `@pixi/ui` includes `Select`, so the frontend can use an existing Pixi UI primitive instead of inventing another custom selector.
  Date/Author: 2026-05-06 / Caleb and Codex.

- Decision: Present enemy-type priority as a ranked list with the selected row and adjacent up/down controls.
  Rationale: A list directly communicates ordering better than a grid of chips. It also makes the reorder buttons belong to the selected row instead of floating separately.
  Date/Author: 2026-05-06 / Caleb and Codex.

- Decision: Keep this as a frontend layout and interaction refactor only.
  Rationale: The backend targeting command and snapshot contracts already exist and are not part of the issue. Changing them would broaden risk without improving the clunky selected HUD.
  Date/Author: 2026-05-06 / Codex.

## Outcomes & Retrospective

Pending.

## Context and Orientation

EDHB is a TypeScript prototype for a 2D hex tower-defense game. The backend simulation is authoritative: callers submit commands to `RunController.enqueueCommand`, advance time with `RunController.tick`, and inspect read-only state through `RunController.getSnapshot`. The Pixi frontend is a local browser starter that renders snapshots and enqueues public commands, but it must not mutate `GameState` directly or copy gameplay constants that snapshots already expose.

The selected HUD lives in `src/frontend/`. `src/frontend/hudMetrics.ts` computes responsive panel rectangles and board viewport space. `src/frontend/hudRenderer.ts` draws panel backgrounds, text, stat grids, setup copy, selected tile copy, selected placed-tower copy, and notices. `src/frontend/hudControls.ts` owns persistent `@pixi/ui` controls such as buttons and the wave progress bar, positions them from `HudMetrics`, and connects user actions back to `FrontendGameApp`. `src/frontend/gameApp.ts` owns the browser `RunController`, selected tile id, selected build tower type, selected priority enemy type, and the callbacks that enqueue `buildTower`, `upgradeTower`, `sellTower`, `setTowerTargetMode`, and `setTowerTargetPriorityOrder` commands.

Current targeting behavior is already implemented. Attacking towers have `TowerSnapshot.targeting`, with a mode and enemy-type priority order. Boost towers expose `targeting: null` because they do not attack. The backend-supported target modes are `farthestAlongPath`, `earliestAlongPath`, `nearestToTower`, `farthestFromTower`, `weakest`, `strongest`, and `enemyTypePriority`. The frontend should continue using those snapshot values and existing commands; this plan changes presentation only.

Root control documents constrain this work. `PRODUCT.md` describes current user-visible Pixi starter behavior and must be updated because it currently mentions direct target-mode buttons. `README.md` also describes the browser workflow and should match the changed target-mode selector. `ARCHITECTURE.md` maps frontend HUD ownership and should mention that selected-tile/tower HUD geometry is split between info and action panels if that becomes the stable shape. `DESIGN.md` requires a board-first, tactical, readable UI with deliberate panel spacing, readable text, enough internal padding, and screenshot review across desktop, narrow desktop, and mobile. `CODESTYLE.md` requires file headers, comments for named functions and methods, explicit public boundary types, `npm run validate`, and a final hand-written non-test code-file line-count review. Hand-written non-test code files should stay below 600 lines; tests may exceed that when it keeps coverage readable.

## Plan of Work

First, capture baseline visual evidence from the unchanged app. Start `npm run dev`, open the local Vite URL with `agent-browser`, drive the app into selected tile and selected tower states, and save screenshots under `plans/17-selected-hud-refactor/screenshots/` plus a short baseline video under `plans/17-selected-hud-refactor/videos/`. Baseline screenshots must include desktop `1440x900`, narrow desktop `900x760`, and mobile `390x844` views of the current selected tower in enemy-type priority mode, plus desktop selected buildable tile and boost tower states. Record the exact artifact paths in this plan.

Next, split HUD geometry in `src/frontend/hudMetrics.ts` and `src/frontend/types.ts`. Keep a setup panel for the pre-run generated/authored/editor setup flow. Add separate selected info and selected action panel bounds for setup-locked gameplay. On compact screens, keep the same vertical order as the current layout: top HUD, board, notice strip, selected HUD panels. On non-compact screens, keep the right rail board-first by reserving the same right-side width and stacking the selected info panel above the selected action panel with a named gap. Update HUD hit areas so both selected panels consume pointer input.

Then refactor `src/frontend/hudRenderer.ts`. When setup is unlocked, draw the existing setup panel. When setup is locked and no placed tower is selected, use the selected info panel for tile identity and tower picking, and use the selected action panel for selected tower catalog stats plus the Build Tower action. When a placed tower is selected, use the selected info panel for tower identity, level, upgrade preview, and stat grid. Use the selected action panel for targeting, enemy-priority editing, and upgrade/sell actions. Boost towers should not show targeting controls, but should still show upgrade/sell controls and a short note that boost towers do not attack.

Next, update `src/frontend/hudControls.ts` and `src/frontend/hudWidgets.ts`. Add a reusable `@pixi/ui` `Select` construction helper using the existing HUD palette and generated Pixi graphics. Create one target-mode `Select` in `HudControlSet`; map its selected item index to backend `TowerTargetMode` values through a small pure helper. Keep the select disabled and visually muted when the selected tower cannot be retargeted. Replace the priority chip grid positioning with five ranked row buttons and adjacent Up/Down buttons aligned with the currently selected row. Keep upgrade/sell and build footer actions centered inside their action panel.

After the implementation compiles, add focused tests. Extend the HUD metrics tests in `tests/frontendHelpers.test.ts` so they assert the split panels do not overlap the board, notice, or each other for desktop, narrow desktop, and mobile. Add tests for the target-mode select mapping helper so invalid indexes fall back safely and each backend mode maps to the intended label/index. Update `README.md`, `PRODUCT.md`, `DESIGN.md`, and `ARCHITECTURE.md` to describe the new current UI and stable HUD ownership without changing roadmap scope.

Finally, validate and capture after evidence. Run `npm run validate`, run the line-count review command from `CODESTYLE.md`, start `npm run dev`, and repeat browser screenshots/video at the same interaction points. Also capture one screenshot with the target-mode dropdown open and one video showing target-mode selection plus priority reorder. Use `review-ui-screenshots` to compare every before/after region: board, top HUD, notice strip, setup/selected panels, tower picker, selected tower stats, target-mode dropdown, priority list, footer actions, and responsive layouts. Fix blocking overlap, clipping, unreadable text, off-center controls, flush-to-border controls, or awkward responsive regressions before publishing.

## Concrete Steps

Run commands from `/home/caleb/EDHB`.

Baseline:

    npm run dev
    agent-browser --session edhb-issue45 set viewport 1440 900
    agent-browser --session edhb-issue45 open http://127.0.0.1:<vite-port>/
    agent-browser --session edhb-issue45 screenshot plans/17-selected-hud-refactor/screenshots/before-selected-tile-desktop.png
    agent-browser --session edhb-issue45 screenshot plans/17-selected-hud-refactor/screenshots/before-priority-desktop.png
    agent-browser --session edhb-issue45 set viewport 900 760
    agent-browser --session edhb-issue45 screenshot plans/17-selected-hud-refactor/screenshots/before-priority-narrow.png
    agent-browser --session edhb-issue45 set viewport 390 844
    agent-browser --session edhb-issue45 screenshot plans/17-selected-hud-refactor/screenshots/before-priority-mobile.png
    agent-browser --session edhb-issue45 record start plans/17-selected-hud-refactor/videos/before-priority-workflow.webm
    agent-browser --session edhb-issue45 record stop

Implementation:

    Edit `src/frontend/hudMetrics.ts`, `src/frontend/types.ts`, `src/frontend/hudRenderer.ts`, `src/frontend/hudControls.ts`, `src/frontend/hudWidgets.ts`, focused frontend helpers, tests, and root docs as described in Plan of Work.

Validation:

    npm run validate
    { rg --files src dev -g '*.ts' -g '*.tsx' -g '*.js' -g '*.jsx' -g '*.css' -g '*.html'; printf '%s\n' index.html vite.config.ts vitest.config.ts; } | sort -u | xargs wc -l | sort -nr

After screenshots and publish:

    npm run dev
    agent-browser --session edhb-issue45-after open http://127.0.0.1:<vite-port>/
    agent-browser --session edhb-issue45-after screenshot plans/17-selected-hud-refactor/screenshots/after-selected-tile-desktop.png
    agent-browser --session edhb-issue45-after screenshot plans/17-selected-hud-refactor/screenshots/after-priority-desktop.png
    agent-browser --session edhb-issue45-after screenshot plans/17-selected-hud-refactor/screenshots/after-priority-dropdown-desktop.png
    agent-browser --session edhb-issue45-after screenshot plans/17-selected-hud-refactor/screenshots/after-priority-narrow.png
    agent-browser --session edhb-issue45-after screenshot plans/17-selected-hud-refactor/screenshots/after-priority-mobile.png
    agent-browser --session edhb-issue45-after record start plans/17-selected-hud-refactor/videos/after-priority-workflow.webm
    agent-browser --session edhb-issue45-after record stop
    git status --short
    git add <intended files>
    git commit -m "Refactor selected HUD layout"
    git push -u origin codex/selected-hud-refactor

## Validation and Acceptance

Frontend acceptance requires a visible Pixi workflow: start a run, pause it, select a buildable tile, inspect tower catalog stats and the Build Tower action in separated panels, build a basic tower, select the placed tower, change target mode from the dropdown-style selector, switch to enemy-type priority, select enemy rows in a ranked list, move one enemy up or down, and see the selected tower snapshot update. Selecting a boost tower should show no target-mode selector or enemy-priority list, while still showing stats and upgrade/sell actions.

Visual acceptance requires desktop `1440x900`, narrow desktop `900x760`, and mobile `390x844` screenshots with no incoherent text/control overlap, clipping, unreadable text, flush-to-border controls, hidden selected states, or action buttons that drift off their visual rail. The target-mode dropdown may intentionally overlay lower action-panel controls while open, but it must look like a menu layer and remain readable. The board must remain visible and usable, and mobile layout must not feel less deliberate than the current baseline.

Test acceptance requires `npm run validate` to pass. The new or updated helper tests should fail against the old geometry or missing mapping helper and pass after the implementation. Root documentation acceptance requires `README.md`, `PRODUCT.md`, `DESIGN.md`, and `ARCHITECTURE.md` to describe the implemented current behavior without claiming new backend capabilities. Code-style acceptance requires the line-count review to be recorded; any hand-written non-test code file over 600 lines or changed file near enough to the limit to create maintainability risk must produce a recommendation for user approval before extra refactoring.

## Idempotence and Recovery

The work is additive and safe to rerun. If the Vite dev server is already running, reuse its printed local URL or let Vite choose another port. If browser capture fails, run `agent-browser doctor --offline --quick`, record the blocker in Surprises & Discoveries, and continue with static validation. If tests or typecheck fail, fix the implementation before after screenshots. Do not reset or discard unrelated user changes. Browser artifacts under this plan directory are durable evidence and should remain in the PR.

## Artifacts and Notes

- Validation:
  - `npm run validate` passed on 2026-05-06T05:10:00Z: TypeScript typecheck, 5 Vitest files / 79 tests, package build, and Vite frontend build.
  - Code-file line-count review passed on 2026-05-06T05:10:00Z. No hand-written non-test file is over 600 lines. The largest files were `src/backend/game/types.ts` at 567 lines, `src/frontend/setupController.ts` at 478 lines, `src/frontend/gameApp.ts` at 465 lines, `src/frontend/hudControls.ts` at 460 lines, and `src/frontend/boardRenderer.ts` at 449 lines.

- Before screenshots:
  - `plans/17-selected-hud-refactor/screenshots/before-selected-tile-desktop.png` at `1440x900`, showing a selected buildable tile with the current single selected-tile panel, tower picker, tower stats, and Build Tower footer action.
  - `plans/17-selected-hud-refactor/screenshots/before-priority-desktop.png` at `1440x900`, showing a selected basic tower in enemy-type priority mode with the current direct mode buttons, priority chip grid, and upgrade/sell footer.
  - `plans/17-selected-hud-refactor/screenshots/before-priority-narrow.png` at `900x760`, showing the same selected basic tower priority state.
  - `plans/17-selected-hud-refactor/screenshots/before-priority-mobile.png` at `390x844`, showing the same selected basic tower priority state.
  - `plans/17-selected-hud-refactor/screenshots/before-boost-desktop.png` at `1440x900`, showing a selected boost tower without targeting controls in the current single selected-tower panel.
- Before video:
  - `plans/17-selected-hud-refactor/videos/before-priority-workflow.webm`, showing the current start, pause, select, build, and priority-mode workflow.
- After screenshots:
  - `plans/17-selected-hud-refactor/screenshots/after-selected-tile-desktop.png` at `1440x900`, showing split selected tile info and tower stat/action panels.
  - `plans/17-selected-hud-refactor/screenshots/after-priority-desktop.png` at `1440x900`, showing a selected basic tower in enemy-type priority mode with split tower info/action panels.
  - `plans/17-selected-hud-refactor/screenshots/after-priority-dropdown-desktop.png` at `1440x900`, showing the open target-mode selector over the selected action panel.
  - `plans/17-selected-hud-refactor/screenshots/after-priority-narrow.png` at `900x760`, showing the same selected basic tower priority state.
  - `plans/17-selected-hud-refactor/screenshots/after-priority-mobile.png` at `390x844`, showing the compact selected basic tower priority state.
  - `plans/17-selected-hud-refactor/screenshots/after-boost-desktop.png` at `1440x900`, showing a selected boost tower with support-aura copy and no targeting controls.
- After video:
  - `plans/17-selected-hud-refactor/videos/after-priority-workflow.webm`, showing start, pause, tile selection, build, target-mode selection from the dropdown, and priority reorder.

## Screenshot UX Review

Artifacts reviewed: all before/after screenshots listed above plus `plans/17-selected-hud-refactor/videos/after-priority-workflow.webm`.

Viewports and states inspected: desktop selected buildable tile, desktop selected basic tower priority mode, desktop open target-mode selector, desktop selected boost tower, narrow selected basic tower priority mode, and mobile selected basic tower priority mode.

Findings fixed during implementation: selected tower catalog stats overlapped in the split action panel; placed-tower stats touched or crossed the info/action panel split; dropdown option text was initially too faint; priority row labels were auto-shrunk by standard button padding; compact placed-tower stats overlapped the upgrade preview.

Remaining deferred issues: none. The mobile board remains small in the same way as the baseline compact layout, but the new selected info/action panels are readable, stay in their panel bounds, and preserve the board/notice/selected-panel vertical order.

## Interfaces and Dependencies

No new npm dependency is planned. Use existing TypeScript, Pixi.js, `@pixi/ui`, Vitest, Vite, `agent-browser`, and the repo-local `review-ui-screenshots` workflow.

At completion, frontend-only types should expose HUD geometry similar to:

    export interface HudMetrics {
      topPanel: HudHitArea;
      setupPanel: HudHitArea;
      selectedInfoPanel: HudHitArea;
      selectedActionPanel: HudHitArea;
      noticePanel: HudHitArea;
      boardViewport: HudHitArea;
      ...
    }

A small pure helper should map dropdown rows to target modes without duplicating backend rules:

    export function getTargetModeSelectIndex(mode: TowerTargetMode): number;
    export function getTargetModeBySelectIndex(index: number): TowerTargetMode;

The frontend must continue to use `RunSnapshot.towers[].targeting` and the existing `setTowerTargetMode` and `setTowerTargetPriorityOrder` commands. No backend command, snapshot, targeting, combat, economy, pathing, or wave semantics should change.

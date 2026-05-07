# UI Quality-of-Life Fixes

This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds.

This plan follows `PLANS.md` from the repository root. It is saved at `plans/25-ui-qol-fixes.md`; the numeric prefix appears only in the filename.

## Purpose / Big Picture

GitHub issue #58 reports that the browser command shell has accumulated visible desktop usability bugs before the next gameplay features land. After this work, a player should be able to open `npm run dev`, see the app named `HexagonsBestagons`, use one clear start/pause/reset control group, see setup controls disappear after the game starts, use top command tabs only when they have visible behavior, select a tile and preview the currently chosen tower's footprint and range before building, and read tower stats in board-relative units that match the visible hex grid.

The work is frontend-visible and also removes the backend-supported `enemyTypePriority` target mode because the issue asks to remove the target mode labeled `Type` from both frontend and backend. The authoritative simulation remains behind `RunController.enqueueCommand`, `RunController.tick`, and `RunController.getSnapshot`; frontend code must continue to render snapshots and enqueue public commands rather than mutate game state directly.

## Progress

- [x] (2026-05-07 02:50Z) Read GitHub issue #58 and confirmed it is an open bug/QoL issue in `xklob/EDHB`.
- [x] (2026-05-07 02:50Z) Read `PLANS.md`, `DESIGN.md`, `CODESTYLE.md`, `PRODUCT.md`, `ARCHITECTURE.md`, `.agents/skills/agent-browser/SKILL.md`, `.agents/skills/review-ui-screenshots/SKILL.md`, and `.agents/skills/ui-mockups/SKILL.md`.
- [x] (2026-05-07 02:50Z) Skimmed likely edit areas in `src/frontend/commandShell.ts`, `src/frontend/commandShellElements.ts`, `src/frontend/commandShellState.ts`, `src/frontend/commandShellFormatters.ts`, `src/frontend/boardRenderer.ts`, `src/frontend/gameApp.ts`, `src/frontend/styles.css`, `src/backend/game/towerTargeting.ts`, `src/backend/simulation/targeting.ts`, and `src/backend/game/types.ts`.
- [x] (2026-05-07 03:00Z) Captured baseline desktop, narrow, and mobile screenshots plus a desktop workflow video before implementation edits, saving them under `plans/25-ui-qol-fixes/screenshots/` and `plans/25-ui-qol-fixes/videos/`.
- [x] (2026-05-07 03:07Z) Performed a baseline screenshot UX review and added newly discovered UI bugs to this plan.
- [x] (2026-05-07 03:05Z) Ran `npm run coverage` before implementation and recorded headline lines, functions, branches, and statements percentages.
- [x] (2026-05-07 03:50Z) Implemented issue #58 fixes in focused frontend/backend slices.
- [x] (2026-05-07 03:46Z) Added or updated Vitest and Playwright coverage for changed behavior.
- [x] (2026-05-07 03:53Z) Repeated screenshots and workflow video after implementation, reviewed them with `review-ui-screenshots`, and recorded the comparison.
- [x] (2026-05-07 03:55Z) Ran final validation: `npm run coverage`, `npm run coverage:check`, `npm run validate`, `git diff --check`, and the code-file line-count review required by `CODESTYLE.md`.

## Surprises & Discoveries

- Observation: The local `agent-browser` binary was not on PATH, but the package exists in dependencies and `npx agent-browser skills get core` worked.
  Evidence: Running `agent-browser skills get core` returned `command not found`; running `npx agent-browser skills get core` printed the current browser workflow.
- Observation: `src/backend/game/types.ts` was already at 567 lines before implementation, close to the 600-line non-test TypeScript preference.
  Evidence: `wc -l src/backend/game/types.ts` reported `567`, so any backend public type edits must be counted carefully and may require a refactor recommendation if the file crosses or nears the threshold further.
- Observation: The reported desktop scroll-jump bug did not reproduce during the first automated canvas-click probe.
  Evidence: In a fresh `1917x876` `agent-browser` session, evaluating `{ pageY: window.scrollY, detailRailTop: document.querySelector('#detail-rail')?.scrollTop }` before and after a canvas click at `(500, 400)` returned `0` for both values. The bug remains in scope because the issue reports it, but the fix may require more targeted reproduction while editing layout and overflow behavior.
- Observation: The baseline desktop screenshots show the right detail rail carrying target-mode and enemy-priority controls even when no targetable tower is selected.
  Evidence: `before-desktop-setup.png` and `before-desktop-started.png` show disabled `Goal`, `Spawn`, `Near`, `Far`, `Weakest`, `Strongest`, `Type`, five priority rows, and enabled-looking `Move Up` / `Move Down` controls below a no-selection or selected-tile state.
- Observation: Mobile also duplicates run controls.
  Evidence: `before-mobile-setup.png` shows a top `Pause` button and a second `Start` / `Pause` / `Reset` row inside the mobile setup panel.
- Observation: The first after-workflow video attempt failed while finalizing through ffmpeg.
  Evidence: `agent-browser record stop` reported an ffmpeg failure when recording at the odd `1917x876` viewport. Retrying at `1916x876` produced `plans/25-ui-qol-fixes/videos/after-desktop-workflow.webm`.

## Decision Log

- Decision: Treat issue #58 as ExecPlan-driven frontend-visible work with baseline screenshots, screenshot UX review, coverage baseline, after screenshots, coverage comparison, and line-count review.
  Rationale: The issue covers multiple UI and backend behavior fixes, and repository guidance requires these artifacts for substantial frontend-visible code changes.
  Date/Author: 2026-05-07 / Codex.
- Decision: Do not run the live `ui-mockups` Stitch workflow before the first implementation pass unless the baseline UX audit reveals a new design-direction choice that needs user selection.
  Rationale: The issue lists specific corrections to the current approved command-shell direction rather than asking for alternative visual directions. `ui-mockups` was read and considered, but this pass is a bug/QoL correction against an existing design. Baseline and after screenshots remain required.
  Date/Author: 2026-05-07 / Codex.
- Decision: Interpret "Target mode Type" as the backend `enemyTypePriority` tower target mode and its frontend label `Type`, not merely a copy tweak.
  Rationale: The issue explicitly says to remove it from both frontend and backend. Keeping an unused backend mode would leave the confusing behavior available through public commands and tests.
  Date/Author: 2026-05-07 / Codex.

## Outcomes & Retrospective

Implementation removed backend and frontend support for the `enemyTypePriority` target mode, removed priority-order commands and UI, moved start/pause/reset into the top rail, removed lower desktop and mobile duplicate run controls, disabled setup tabs after setup locks, removed future placeholder sections, and made top tabs rerender real desktop/mobile content. The browser title, brand lockup, and battlefield label now use `HexagonsBestagons`.

Selected empty tiles now show a translucent ghost body for the currently selected tower type plus the existing range ring. Selected-tile copy now avoids raw coordinates and obvious buildable flags. Command-shell tower distance and speed readouts convert snapshot world units into board-relative display units where one hex diameter equals `10`, without changing backend values or Pixi drawing scale.

Root docs were updated in `README.md`, `PRODUCT.md`, `ARCHITECTURE.md`, and `DESIGN.md` to match the current public targeting contract, browser workflow, command-shell layout, and display-unit rule.

## Context and Orientation

The EDHB browser frontend is a hybrid UI. Pixi.js draws the tactical hex board through `src/frontend/boardRenderer.ts`; DOM code draws the command shell through `src/frontend/commandShell.ts`, `src/frontend/commandShellElements.ts`, `src/frontend/commandShellState.ts`, and `src/frontend/commandShellFormatters.ts`. `src/frontend/gameApp.ts` coordinates the browser `RunController`, selected tile, selected tower type, pause state, setup state, Pixi rendering, and DOM callbacks.

The backend simulation is authoritative. `src/backend/game/types.ts` defines public command and snapshot types. `src/backend/game/towerTargeting.ts` defines supported target modes and defaults. `src/backend/simulation/targeting.ts` chooses enemies during combat. `src/backend/simulation/towerCommands.ts` validates and applies target-mode commands. Tests should prefer public `RunController` behavior unless a focused helper test is clearer.

`DESIGN.md` requires a board-first strategy UI with compact, readable controls, deliberate spacing, visible disabled states, and professional screenshot review across desktop, narrow/tablet, and mobile. `CODESTYLE.md` requires top-level file comments, comments on named functions and methods, 2-space TypeScript/CSS/HTML style, explicit exported boundary types, no casual `any`, and a strong preference that hand-written non-test TypeScript/JavaScript files stay below 600 lines while hand-written CSS/HTML stay below 2000 lines. Test files may exceed 600 lines when that keeps behavior coverage readable.

`PRODUCT.md` currently says the frontend exposes target-mode controls, ranked enemy-priority controls, placeholder future tabs, and EDHB command-shell copy. Issue #58 changes current user-visible behavior, so `PRODUCT.md` must be updated. `ARCHITECTURE.md` currently documents `enemyTypePriority`, `setTowerTargetPriorityOrder`, and placeholder UI sections; removing the backend mode and related UI changes require an architecture update. `DESIGN.md` may need a short update if this pass creates a stable rule for top command tabs, status controls, or stat units. `ROADMAP.md` is only in scope if the work changes future priorities; otherwise it should remain untouched.

## Known Bug List

The issue-reported desktop bugs are:

1. Clicking anywhere on the screen except the right scrollbar moves the scrollbar down.
2. Top info-bar buttons for setup, build, tower, target, intel, upgrades, and walls do nothing and are not pressable.
3. The pause button is duplicated in the lower-left and lower-right control areas.
4. The map setup panel should disappear after game start.
5. Target mode `Type` is too clunky and confusing and should be removed from frontend and backend.
6. The `Future Tabs` panel should be removed from the sidebar.
7. The running/paused state indicator is duplicated in the top info bar and sidebar.
8. `EDHB Command Shell` and `Sector 04` should be replaced with the app name `HexagonsBestagons`.
9. The next wave info in the bottom-left info bar is partially cut off.
10. Start and pause should live in the top-right info bar, reset should move next to them, and lower-left start/pause/reset controls should be removed.
11. Selecting a tile should show a ghost preview of the currently selected tower type, including its range.
12. The right status bar should not show selected-tile coordinates or the obvious buildable status.
13. Tower stat numbers should be contextualized using a rule that one hexagon diameter equals 10 displayed distance units, while preserving visual gameplay behavior where possible.

Baseline screenshot UX review added these bugs:

14. Target-mode and enemy-priority controls are visible when no tower is selected or when the selected tile is empty; this clutters the rail and exposes disabled or irrelevant controls.
15. `Move Up` and `Move Down` priority buttons can appear enabled or partly clipped even when priority movement cannot do anything.
16. The right detail rail can require scrolling to reach hidden setup or future placeholder content after start, which makes removed or irrelevant panels still part of the desktop UI even when they are not visible at the top.
17. The narrow desktop top rail is cramped: `WALLS`, `STATUS READY`, and `PAUSE` crowd together near the right edge.
18. Mobile has the same duplicate run-control concept as desktop: a top `Pause` button plus in-panel `Start` / `Pause` / `Reset` controls.
19. The current selected-empty-tile preview draws only a range ring and selected hex highlight; it does not draw a ghost tower body for the selected tower type.
20. The selected-tower baseline proves the issue's stat-context complaint: `Range 125 > 135`, `Speed 260`, and `Radius 4` appear without units that relate them to the visible hex grid.

## Plan of Work

First, start the unchanged app with `npm run dev` and use `npx agent-browser` to capture baseline artifacts. The desktop capture should include the setup state, post-start state, a selected empty tile with the tower picker visible, a selected tower if practical, and the target panel if a tower is built. A narrow/tablet and mobile capture should verify whether the fixes create responsive regressions even though the issue is primarily desktop-focused. A desktop video should show the current build/start/pause/reset/tab workflow and any scrollbar bug that can be reproduced. Run the screenshot UX review skill against these artifacts and add newly discovered bugs to the `Known Bug List`.

Second, run `npm run coverage` and record the headline percentages in `Artifacts and Notes`. This must happen before implementation edits.

Third, fix the DOM shell layout and control issues in `src/frontend/commandShell.ts`, `src/frontend/commandShellElements.ts`, `src/frontend/commandShellState.ts`, `src/frontend/commandShellFormatters.ts`, `src/frontend/types.ts`, and `src/frontend/styles.css`. The top rail should become the only desktop run-control location for start/pause/reset. Duplicate status indicators and lower tray run buttons should be removed. The brand lockup should read `HexagonsBestagons`. Setup controls should disappear after setup locks. The right rail should stop showing selected tile coordinates and obvious buildable status. Placeholder `Future Tabs` content should be removed, and top tabs should either expose real section-specific content or be removed/disabled when they have no implemented behavior. The bottom next-wave readout should fit without truncating important composition text.

Fourth, add selected-tile tower ghosting in `src/frontend/boardRenderer.ts` and related render-state plumbing if needed. When a valid empty selected tile and selected tower type exist, the board should draw a subtle ghost tower body on the tile plus the selected tower range. This must not submit commands or mutate backend state.

Fifth, remove the `enemyTypePriority` target mode from backend and frontend behavior. Update `TowerTargetMode`, `TOWER_TARGET_MODES`, target-mode validation, target scoring, frontend parsing/formatting, priority UI rendering, app callbacks, tests, and docs so there is no public `Type` target-mode choice. If the priority-order command and snapshot field become dead, remove them in the same pass or keep only the minimum compatibility surface justified in the Decision Log.

Sixth, introduce display-unit formatters for board-distance values. The issue defines one hexagon diameter as 10 displayed distance units. The backend should keep existing world units and visual behavior. The frontend should format player-facing range, projectile speed, projectile radius, beam width, splash radius, and support aura range from snapshot values by dividing by the current board tile diameter and multiplying by 10. Tests should prove that the formatter keeps visual behavior separate from display units.

Seventh, update root docs. `PRODUCT.md` must describe the new current UI behavior and the removal of type-priority targeting. `ARCHITECTURE.md` must remove backend/frontend references to `enemyTypePriority` and stale priority UI flows. `DESIGN.md` should be updated only if the implementation creates durable design rules beyond this bug pass.

Finally, validate behavior and maintainability. Add or update Vitest tests for command-shell view models, formatters, targeting removal, and board renderer behavior where practical. Add or update Playwright E2E tests for the visible workflow: top controls work, setup disappears after start, lower run controls are gone on desktop, selected tile preview is visible, and `Type` is absent. Repeat the screenshots/video at matching viewports and interaction states, review them with `review-ui-screenshots`, run final coverage and validation commands, and perform the required line-count review before calling the plan complete.

## Concrete Steps

Run from `/home/caleb/EDHB` unless a step explicitly says otherwise.

1. Start the current app:

       npm run dev

   Keep the dev server running until baseline screenshots and videos are captured.

2. Capture baseline artifacts with `npx agent-browser`. Use desktop `1917x876` to match the issue screenshot when possible, plus a narrow/tablet viewport and a mobile viewport. Save paths under:

       plans/25-ui-qol-fixes/screenshots/before-desktop-setup.png
       plans/25-ui-qol-fixes/screenshots/before-desktop-started.png
       plans/25-ui-qol-fixes/screenshots/before-desktop-selected-tile.png
       plans/25-ui-qol-fixes/screenshots/before-desktop-selected-tower-target.png
       plans/25-ui-qol-fixes/screenshots/before-narrow-setup.png
       plans/25-ui-qol-fixes/screenshots/before-mobile-setup.png
       plans/25-ui-qol-fixes/videos/before-desktop-workflow.webm

3. Use `.agents/skills/review-ui-screenshots/SKILL.md` to inspect the baseline artifacts one region at a time. Add discovered bugs to this plan before implementation edits.

4. Run coverage baseline:

       npm run coverage

   Record headline lines, functions, branches, and statements percentages in this plan.

5. Implement the code changes in focused slices. After each slice, run the smallest useful checks, such as:

       npm run typecheck
       npm run test:unit -- tests/commandShell.test.ts
       npm run test:unit -- tests/frontendRenderer.test.ts
       npm run test:unit -- tests/simulation.test.ts

6. Run Playwright focused checks or update them as needed:

       npm run test:e2e

7. Repeat matching after artifacts:

       plans/25-ui-qol-fixes/screenshots/after-desktop-setup.png
       plans/25-ui-qol-fixes/screenshots/after-desktop-started.png
       plans/25-ui-qol-fixes/screenshots/after-desktop-selected-tile.png
       plans/25-ui-qol-fixes/screenshots/after-desktop-selected-tower-target.png
       plans/25-ui-qol-fixes/screenshots/after-narrow-setup.png
       plans/25-ui-qol-fixes/screenshots/after-mobile-setup.png
       plans/25-ui-qol-fixes/videos/after-desktop-workflow.webm

8. Run final validation:

       npm run coverage
       npm run coverage:check
       npm run validate
       git diff --check

9. Run a code-file line-count review similar to:

       { rg --files src dev scripts -g '*.ts' -g '*.tsx' -g '*.js' -g '*.jsx' -g '*.mjs' -g '*.css' -g '*.html'; printf '%s\n' index.html vite.config.ts vitest.config.ts; } | sort -u | xargs wc -l | sort -nr

   Record any over-limit or near-limit changed non-test files. If a refactor, file split, helper extraction, stylesheet split, or dependency addition is recommended, stop and ask the user before implementing that follow-up.

## Validation and Acceptance

The implementation is accepted only when these observable behaviors are true:

- In the desktop browser frontend, the top rail identifies the app as `HexagonsBestagons` and provides the active start/pause/reset controls.
- The lower desktop build tray no longer duplicates start, pause, or reset.
- Setup controls are visible before the run starts and absent from the right rail after the run starts.
- Top command tabs that remain visible have real section behavior; unimplemented future placeholder panels are not shown as a `Future Tabs` sidebar panel.
- `Type` is not available as a target mode in frontend controls or backend-supported target-mode validation.
- Selecting an empty tile draws a ghost preview for the currently selected tower type and a range ring without building the tower.
- Selected-tile sidebar copy avoids raw coordinates and obvious buildable metadata.
- Tower distance and speed readouts use display units where one hexagon diameter equals 10 distance units while gameplay behavior and Pixi ranges remain unchanged.
- The next-wave readout is readable at the issue desktop width and does not hide essential composition text.
- Baseline and after screenshots/videos are saved under the paths listed above and reviewed with `review-ui-screenshots`.
- `npm run coverage` before and after implementation are recorded and do not show an unexplained 2 percentage point drop in headline metrics or a meaningful drop in changed areas.
- `npm run coverage:check`, `npm run validate`, `git diff --check`, and the line-count review pass or have documented follow-up.

Root docs acceptance:

- `PRODUCT.md` matches current user-visible behavior after the UI fixes and no longer claims the current product exposes type-priority targeting if that mode is removed.
- `ARCHITECTURE.md` matches the remaining frontend/backend targeting contract and command-shell structure.
- `DESIGN.md` is updated only if the final UI establishes durable visual rules not already captured there.

## Idempotence and Recovery

The screenshot, video, coverage, and validation commands are safe to rerun. If the dev server is already running on Vite's default port, use the URL printed by the running server or restart it cleanly. If baseline screenshots cannot be captured because implementation has already started, record that limitation here and capture from a clean checkout or detached worktree when practical. Do not use destructive git commands to recover; inspect `git status` and work with any unrelated user changes.

Removing the backend `enemyTypePriority` mode changes public TypeScript types in this prototype. Because EDHB is private and early-stage, this is acceptable only because issue #58 explicitly requests removal from frontend and backend. Tests and root docs must move with the type change.

## Artifacts and Notes

Issue URL:

    https://github.com/xklob/EDHB/issues/58

Coverage baseline:

    npm run coverage completed before implementation on 2026-05-07.
    Test Files: 10 passed (10).
    Tests: 123 passed (123).
    Statements: 96.16% (2004/2084).
    Branches: 92.32% (1263/1368).
    Functions: 99.33% (451/454).
    Lines: 96.08% (1940/2019).

Coverage final:

    npm run coverage completed after implementation on 2026-05-07.
    Test Files: 10 passed (10).
    Tests: 122 passed (122).
    Statements: 95.97% (1980/2063).
    Branches: 91.98% (1217/1323).
    Functions: 99.32% (443/446).
    Lines: 95.89% (1917/1999).
    Comparison: headline metrics changed by less than 1 percentage point from baseline, so no unexplained 2 percentage point drop occurred.

Screenshot UX review:

    Baseline artifacts reviewed:
    plans/25-ui-qol-fixes/screenshots/before-desktop-setup.png at 1917x876, setup state.
    plans/25-ui-qol-fixes/screenshots/before-desktop-started.png at 1917x876, active run with no selection.
    plans/25-ui-qol-fixes/screenshots/before-desktop-selected-tile.png at 1917x876, selected empty tile.
    plans/25-ui-qol-fixes/screenshots/before-desktop-selected-tower-target.png at 1917x876, selected built tower and target controls.
    plans/25-ui-qol-fixes/screenshots/before-narrow-setup.png at 900x900, narrow setup.
    plans/25-ui-qol-fixes/screenshots/before-mobile-setup.png at 390x844, mobile setup.
    plans/25-ui-qol-fixes/videos/before-desktop-workflow.webm at 1917x876, tab/start/pause/select/build/reset workflow.

    Screenshot UX Review:
    Blocking findings are the issue-reported duplicate controls, stale setup/future content, `Type` targeting, coordinate/buildable tile metadata, unreadable stat units, next-wave truncation, and missing ghost tower body. Additional findings from review are irrelevant target/priority controls without a selected tower, enabled-looking priority movement buttons in non-targeting states, cramped narrow top rail, and duplicate mobile run controls. No deferred visual issues have been approved yet.

After implementation artifacts reviewed:
    plans/25-ui-qol-fixes/screenshots/after-desktop-setup.png at 1917x876, setup state.
    plans/25-ui-qol-fixes/screenshots/after-desktop-started.png at 1917x876, active run with no selection.
    plans/25-ui-qol-fixes/screenshots/after-desktop-selected-tile.png at 1917x876, paused run with selected empty tile.
    plans/25-ui-qol-fixes/screenshots/after-desktop-selected-tower-target.png at 1917x876, paused run with selected built tower and target controls.
    plans/25-ui-qol-fixes/screenshots/after-narrow-setup.png at 900x900, narrow setup.
    plans/25-ui-qol-fixes/screenshots/after-mobile-setup.png at 390x844, mobile setup.
    plans/25-ui-qol-fixes/videos/after-desktop-workflow.webm at 1916x876, tab/start/pause/select/build/target/reset workflow.

    Screenshot UX Review:
    No blocking findings remain. Desktop review confirmed the top rail names HexagonsBestagons, start/pause/reset live only in the top-right control group, setup controls disappear after start, implemented tabs change the detail rail, `Type` targeting and priority controls are absent, future placeholder sections are absent, selected empty tiles show a ghost tower body plus range ring, selected-tile copy avoids coordinates/buildable status, target controls show only the remaining six modes for attacking towers, and bottom wave/status text fits without clipping. Narrow and mobile captures keep the board visible, avoid the duplicate mobile run-control row, and preserve readable status/action controls. The only intentional viewport difference is that the after video uses 1916px width so ffmpeg can finalize the WebM.

Line-count review:

    Preliminary context: `src/backend/game/types.ts` was 567 lines before implementation, close to the 600-line non-test TypeScript preference.
    Final review: the largest hand-written code files are `src/frontend/styles.css` at 1006 lines, `src/backend/game/types.ts` at 555 lines, `src/frontend/gameApp.ts` at 491 lines, and `src/frontend/boardRenderer.ts` at 489 lines. No changed non-test TypeScript/JavaScript file is over the 600-line preference, and no changed CSS/HTML file is over the 2000-line preference. `types.ts` remains near the TypeScript limit but decreased from the baseline, so no follow-up split is recommended for this issue.

Final validation:

    npm run typecheck passed.
    npm run test:unit passed: 10 files, 122 tests.
    npm run test:e2e passed: 5 Playwright workflow tests.
    npm run coverage:check passed the 90% frontend, backend, and aggregate source gates.
    npm run validate passed typecheck, unit/tooling tests, Playwright E2E, package build, and frontend build.
    git diff --check passed.

## Interfaces and Dependencies

Use the existing dependencies: Pixi.js for board rendering, DOM APIs for command-shell controls, Vite for the browser dev server, Vitest for unit coverage, and Playwright for browser workflow tests. Do not add another frontend framework, rendering stack, browser runtime, or persistence layer.

The public command/snapshot boundary remains `RunController.enqueueCommand`, `RunController.tick`, and `RunController.getSnapshot`. The frontend may read `RunSnapshot.board.tileRadius` and tower/enemy/projectile stats from snapshots for display formatting, but it must not import private simulation constants for gameplay values. Browser workflow tests may use the read-only `?edhbTest=1` bridge for observation and tile coordinate translation, but they must still drive gameplay through DOM buttons and canvas clicks.

Revision note 2026-05-07: Created the initial plan after reading issue #58, repository control documents, browser/screenshot skills, and likely frontend/backend edit areas. The plan intentionally delays implementation until baseline visual audit and coverage baseline are recorded.

Revision note 2026-05-07: Added baseline screenshot and video artifact paths, screenshot UX review findings, and the first automated scroll-jump probe result before implementation edits.

Revision note 2026-05-07: Added the pre-implementation `npm run coverage` baseline required for code-changing ExecPlans.

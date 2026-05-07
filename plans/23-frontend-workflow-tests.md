# Frontend Workflow Test Coverage

This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds.

This plan follows `PLANS.md` in the repository root. It is saved at `plans/23-frontend-workflow-tests.md`, using the next available two-digit filename after Plan 22. The number appears only in the filename, not in this title.

## Purpose / Big Picture

Plan 22 moved EDHB from a Pixi-only HUD to a hybrid browser UI where Pixi renders the top-down battlefield and the DOM renders the command shell. That refactor passed screenshots, helper tests, and `npm run validate`, but core browser workflows still regressed: active waves did not present pause/resume clearly, some tower builds looked enabled but failed without clear feedback, and map selection became hard to find. After this plan is complete, EDHB will have repeatable frontend tests that exercise real browser actions through DOM buttons and canvas clicks so those regressions fail before a UI plan is called complete.

This plan creates two test layers. Fast Vitest DOM tests cover the command-shell renderer and every feasible `button[data-action]` route without touching real files or browser dialogs. Playwright end-to-end tests run the Vite app in Chromium, click real DOM controls and Pixi canvas tiles, and observe state through a read-only test bridge that is enabled only with `?edhbTest=1`. The bridge may read snapshots and canvas coordinates, but it must not enqueue commands or mutate game state; user actions still happen through the visible frontend.

## Progress

- [x] (2026-05-06T23:08:37Z) Created this ExecPlan from the approved Plan 23 direction: Playwright plus Vitest, Playwright included in `npm run validate`, exhaustive first pass for feasible frontend actions, and route-only coverage for risky save/delete/import/copy controls.
- [x] (2026-05-06T23:23:43Z) Added `@playwright/test`, `happy-dom`, `playwright.config.ts`, `npm run dev:e2e`, `npm run test:e2e`, and wired Playwright into `npm run validate`.
- [x] (2026-05-06T23:23:43Z) Added the read-only `?edhbTest=1` browser test bridge through `src/frontend/testBridge.ts` and read-only methods on `FrontendGameApp`.
- [x] (2026-05-06T23:23:43Z) Added `tests/commandShell.test.ts` for DOM route coverage of command-shell actions, including route-only project-map controls.
- [x] (2026-05-06T23:23:43Z) Added Playwright workflow coverage for desktop setup, mobile setup discovery, pause/resume, build success, rejected-build notice visibility, and tower upgrade/target/priority/sell actions.
- [x] (2026-05-06T23:23:43Z) Fixed Plan 22 UI regressions against the new tests: setup is primary before start, mobile has a Setup tab, pause is a first-class visible state, rejected build notices are visible, and running waves no longer rebuild the DOM shell every simulation tick.
- [x] (2026-05-06T23:23:43Z) Updated root docs for the new frontend workflow test command and test bridge.
- [x] (2026-05-06T23:37:14Z) Ran `npm run validate`; typecheck, 89 Vitest tests, 10 tooling tests, 5 Playwright E2E tests, package build, and frontend build all passed.
- [x] (2026-05-06T23:37:14Z) Captured after-regression screenshots and workflow video under `plans/22-ui-refactor/screenshots/after-regression-fixes/` and `plans/22-ui-refactor/videos/after-regression-fixes/`.
- [x] (2026-05-06T23:37:14Z) Ran the screenshot UX review and saved findings to `plans/22-ui-refactor/after-regression-fixes-ux-review.md`; no blocking or major issues remain.
- [x] (2026-05-06T23:37:14Z) Ran the final line-count review. `src/frontend/styles.css` is 1064 lines, below the 2000-line CSS threshold. The largest changed non-test TypeScript files are `src/frontend/gameApp.ts` at 546 lines, `src/frontend/setupController.ts` at 478 lines, `src/frontend/boardRenderer.ts` at 446 lines, `src/frontend/commandShell.ts` at 410 lines, and `src/frontend/commandShellElements.ts` at 331 lines. No file exceeds its threshold, but `gameApp.ts` is close enough that future frontend-coordinator work should split responsibilities before adding much more code there.
- [x] (2026-05-07T01:57:35Z) Addressed PR #57 review feedback by resetting the automatic command-shell render throttle whenever `FrontendGameApp` replaces its `RunController`. Added a happy-dom regression for the stale-shell reset sequence. Validation passed with `npm run test:unit -- tests/frontendGameApp.test.ts`, `npm run validate`, `npm run coverage:check`, and `git diff --check`. The touched source line count is `src/frontend/gameApp.ts` at 550 lines, still under the 600-line threshold.

## Surprises & Discoveries

- Observation: The current repo has Vitest but no browser end-to-end test runner.
  Evidence: `package.json` has `test:unit`, `test:tooling`, and `validate`, but no Playwright dependency or `test:e2e` script.

- Observation: Existing frontend tests are pure helper tests.
  Evidence: `tests/frontendHelpers.test.ts` covers board layout, formatting, setup helpers, project-map parsing, and command-shell view-model data, but it does not instantiate `CommandShell`, click DOM buttons, click the Pixi canvas, or run a browser app workflow.

- Observation: A read-only bridge is needed for robust canvas workflow tests.
  Evidence: Pixi board tiles are drawn inside one canvas, so Playwright cannot query a tile by DOM role. The bridge will let tests translate a tile id from the current snapshot to screen coordinates without bypassing user-facing clicks.

- Observation: The first Playwright run caught a click-stability issue that manual review missed.
  Evidence: While a wave was running, `FrontendGameApp` rerendered the DOM command shell on every simulation tick. Playwright repeatedly found the Pause button, then saw it detached before the click could complete. The fix keeps Pixi animating every tick but reduces automatic command-shell replacement during running ticks to about once per second; user actions still force immediate shell renders.

- Observation: The command-shell render throttle must be reset when the backend controller timeline resets.
  Evidence: PR #57 review found that after a long run, Reset replaced the `RunController` and returned `snapshot.tick` near zero while `lastAutoShellRenderTick` kept the prior run's larger tick. The next run could leave wave, lives, money, or notice text stale until the new tick caught up. `replaceControllerForSelection()` now resets the marker to the new snapshot tick, and `tests/frontendGameApp.test.ts` covers the reset/start sequence.

- Observation: The after-regression screenshot review caught a mobile workflow gap after the automated tests were added.
  Evidence: The mobile setup tab exposed map selection, but the visible mobile command panel did not always keep Start/Pause/Reset close to the active tab. The final UI adds compact persistent mobile run controls, and the Playwright mobile workflow now proves Start and Pause through the mobile surface.

## Decision Log

- Decision: Use Playwright for browser workflow tests and keep Vitest for fast DOM and helper tests.
  Rationale: Playwright can prove real browser workflows that screenshots and pure helpers missed, while Vitest can cheaply exhaust command-shell button routing.
  Date/Author: 2026-05-06 / Caleb and Codex.

- Decision: Include Playwright in `npm run validate`.
  Rationale: Plan 22 failed because the normal completion gate did not run frontend workflow tests. Making E2E part of validation prevents contributors from accidentally skipping it.
  Date/Author: 2026-05-06 / Caleb.

- Decision: Make the browser bridge read-only and query-gated.
  Rationale: Tests need reliable snapshot and canvas-coordinate observation, but they must still click real UI controls. Exposing mutation methods would weaken the tests by bypassing the code paths under review.
  Date/Author: 2026-05-06 / Caleb and Codex.

- Decision: Cover project map save/delete/import/copy controls as route-only for this plan.
  Rationale: Caleb chose not to perform risky real side effects in Plan 23. DOM tests should prove those buttons dispatch callbacks when enabled, but E2E tests should not write checked-in authored-map assets or depend on real dialogs.
  Date/Author: 2026-05-06 / Caleb.

- Decision: The UI mockup workflow does not apply.
  Rationale: This plan adds test coverage and fixes known workflow regressions against the already-approved Plan 22 design direction. It does not introduce a new visual direction that needs selectable mockups.
  Date/Author: 2026-05-06 / Codex.

## Outcomes & Retrospective

Plan 23 is implemented. EDHB now has Playwright E2E coverage in `npm run validate`, a read-only `?edhbTest=1` browser bridge for observing snapshots and canvas tile coordinates, fast happy-dom coverage for command-shell button routes, and browser workflow tests for the regressions that escaped Plan 22 review.

The new tests prove setup/map controls on desktop and mobile, Start/Pause/Resume/Reset behavior, valid tower building before and after a wave starts, rejected build feedback, and selected-tower upgrade, sell, target-mode, and enemy-priority controls. Risky project-map actions such as import, copy, save, and delete are covered as route-only DOM callbacks rather than real file or dialog side effects.

The implementation also fixed Plan 22's known workflow regressions: setup is primary while setup is unlocked, mobile has an explicit Setup tab and compact run controls, pause now presents `Paused` as a first-class state, rejected build notices are prominent in the command shell, and the DOM command shell no longer replaces active buttons every simulation tick during running waves.

Remaining test gaps are intentionally bounded. Playwright currently targets Chromium desktop plus responsive mobile viewport coverage, not a full browser matrix. Project-map file import/export/delete side effects are not driven end to end because this plan chose route-only coverage for those destructive or dialog-backed actions. After the PR #57 review fix, `src/frontend/gameApp.ts` remains under the 600-line source threshold at 550 lines, but future coordinator work should split it before it becomes the next oversized frontend file.

## Context and Orientation

EDHB is a TypeScript tower-defense prototype with an authoritative backend simulation and a browser frontend. The backend exposes `RunController.enqueueCommand()`, `RunController.tick()`, and `RunController.getSnapshot()` as the public boundary. Browser code must submit commands through that boundary and render read-only snapshots; it must not mutate backend `GameState` directly.

The current browser frontend lives under `src/frontend/`. `src/frontend/main.ts` initializes Pixi inside the `#stage-host` battlefield and creates `FrontendGameApp`. `src/frontend/gameApp.ts` owns the browser run controller, pause flag, selected tile, setup controller, board pointer routing, fixed-step ticker, `BoardRenderer`, and `CommandShell`. `src/frontend/boardRenderer.ts` draws board tiles, the current path, towers, enemies, projectiles, and effects into Pixi. `src/frontend/commandShellState.ts` converts snapshots into presentation view models. `src/frontend/commandShell.ts` renders DOM controls and routes `button[data-action]` clicks to typed callbacks. `src/frontend/commandShellElements.ts` creates the actual buttons, tabs, setup controls, tower cards, target-mode buttons, priority rows, and route-only project-map controls.

Plan 22 was reopened in `plans/22-ui-refactor.md` after workflow regressions escaped review. It is complete again only because this plan adds frontend workflow tests and the UI has been fixed to pass them. Plan 22 progress and outcomes now record the matching regression-fix evidence.

Root control documents constrain the work. `README.md` and `AGENTS.md` list validation commands and must mention the new E2E command. `ARCHITECTURE.md` must document the test-only bridge because it is a browser integration seam. `CODESTYLE.md` requires hand-written non-test TypeScript and JavaScript-style files to stay under 600 lines, hand-written HTML and CSS under 2000 lines, and a final line-count review before code-changing plans are complete. Test files may exceed 600 lines when keeping related coverage together is clearer.

## Plan of Work

First, add Playwright and a DOM test environment. Add `@playwright/test` and `happy-dom` as development dependencies. Add `test:e2e` for Playwright, `dev:e2e` for a strict local Vite test server on a fixed port, and include `test:e2e` in `npm run validate` after `npm test`. Add `playwright.config.ts` with Chromium as the first target, a fixed local base URL, Vite web server startup, and screenshots or traces on failure.

Second, add a read-only test bridge. Create a small `src/frontend/testBridge.ts` module and register it from `src/frontend/main.ts` only when `new URLSearchParams(window.location.search).get("edhbTest") === "1"`. Add narrow public read methods on `FrontendGameApp` so the bridge can return the latest `RunSnapshot`, pause state, selected tile id, latest notice, setup view state, and screen coordinates for a tile id. Do not expose methods that enqueue commands, change setup, change selection, advance ticks, or mutate state.

Third, add Vitest DOM renderer tests. Use a file-level happy-dom environment for a new `tests/commandShell.test.ts`. Build the required shell DOM hosts, instantiate `CommandShell` with spy callbacks, render representative ready, selected-tile, selected-tower, locked, and mobile-tab states, click each feasible `button[data-action]`, and assert the matching callback or local tab update. Include a guard that gathers rendered `button[data-action]` values and fails when a new action appears without coverage. Include route-only assertions for `copy-json`, `import-json`, `save-map`, and `delete-map`; do not call the real setup controller for those actions in this test.

Fourth, add Playwright workflow tests under `tests/e2e/`. Tests must visit `/?edhbTest=1`, wait for `window.__EDHB_TEST__`, click DOM buttons through locators, click Pixi tiles through bridge-provided screen coordinates, and assert state through the bridge plus visible text. Required workflows are desktop setup controls, mobile setup discovery, active-wave pause/resume, valid build before and after start, invalid build rejection with a visible notice, and tower upgrade/sell/targeting/priority controls.

Fifth, fix the Plan 22 UI defects against those tests. Make pause a first-class presentation state, so a paused running run visibly reads `Paused` and resume reads clearly. Make setup/map selection primary while setup is unlocked: on desktop, setup should be the first right-rail section before start; on mobile, add a visible Setup tab and render setup controls without requiring the player to dig through the Build panel. Make backend rejection notices prominent enough that a failed build has visible feedback in desktop and mobile command surfaces.

Sixth, update docs and plans. Update `README.md`, `AGENTS.md`, and `ARCHITECTURE.md` for the new test command and read-only bridge. Update `plans/22-ui-refactor.md` so it records that Plan 23 tests now exist and that Plan 22 fixes were validated against them. Update this plan throughout implementation.

## Concrete Steps

Run all commands from `/home/caleb/EDHB`.

1. Confirm the current branch and dirty worktree:

       git status --short --branch

   Do not revert unrelated Plan 22 changes or user-created artifacts.

2. Install test dependencies:

       npm install --save-dev @playwright/test happy-dom
       npx playwright install chromium

3. Add package scripts and Playwright config:

       npm run dev:e2e
       npm run test:e2e

   `dev:e2e` should serve Vite on a strict fixed port. `test:e2e` should run Playwright tests against that port.

4. Add `src/frontend/testBridge.ts` and register it from `src/frontend/main.ts` after `FrontendGameApp.initialize()` finishes. Add only read methods on `FrontendGameApp`.

5. Add `tests/commandShell.test.ts` for DOM routing coverage.

6. Add `tests/e2e/frontend-workflows.spec.ts` and any small helper file under `tests/e2e/`.

7. Run the new tests before fixing UI regressions when practical:

       npm run test:e2e

   Record in this plan which tests fail against the current Plan 22 implementation. The expected failures should include pause presentation, setup discoverability, or rejected-build notice visibility.

8. Fix the Plan 22 UI regressions in `src/frontend/commandShellState.ts`, `src/frontend/commandShell.ts`, `src/frontend/commandShellElements.ts`, `src/frontend/gameApp.ts`, and `src/frontend/styles.css` as needed. Keep gameplay mutation behind `RunController`.

9. Update root docs and Plan 22.

10. Run focused validation:

       npm run test:unit
       npm run test:e2e
       npm run build:frontend

11. Run full validation:

       npm run validate

12. Start the app and capture browser evidence for the fixed Plan 22 workflows:

       npm run dev
       npx agent-browser skills get core

   Save screenshots under `plans/22-ui-refactor/screenshots/after-regression-fixes/` and videos under `plans/22-ui-refactor/videos/after-regression-fixes/`. Required screenshots are desktop setup-first, desktop paused active wave, desktop rejected-build notice, mobile setup tab, mobile selected tile or build, and mobile paused state. Required video is a desktop workflow covering setup, start, pause, resume, build, rejected build, and map selection.

13. Run the `review-ui-screenshots` workflow over the new artifacts and save findings to `plans/22-ui-refactor/after-regression-fixes-ux-review.md`.

14. Run the final line-count review:

       wc -l index.html src/frontend/*.ts src/frontend/*.css tests/*.ts tests/e2e/*.ts README.md AGENTS.md ARCHITECTURE.md plans/22-ui-refactor.md plans/23-frontend-workflow-tests.md

   Record changed non-test source files over or near the 600-line threshold and changed HTML/CSS files over or near the 2000-line threshold. Test files may exceed 600 lines for readability.

15. Run whitespace validation:

       git diff --check

## Validation and Acceptance

The work is accepted only when `npm run validate` includes Playwright E2E tests and passes. The expected validation chain is typecheck, unit and tooling tests, E2E tests, package build, and frontend build.

The Playwright tests must prove these user-visible behaviors through real UI clicks: setup/map controls are discoverable and change state on desktop and mobile; Start begins a run; Pause visibly changes the run to `Paused` and stops ticks from advancing; Resume advances ticks again; Build creates towers on valid selected tiles before and after start; rejected builds leave tower count unchanged and show a visible rejection notice; selected tower controls can upgrade, sell, change target mode, and reorder enemy priority.

The Vitest DOM tests must prove every feasible command-shell `button[data-action]` route dispatches the correct callback or local tab state, and that disabled buttons do not dispatch. Route-only project-map controls must be covered without real file writes or browser dialogs.

Plan 22 can be marked complete again only after this plan's tests pass and Plan 22 records the regression fixes, screenshots/videos, screenshot UX review, validation evidence, and final line-count review.

## Idempotence and Recovery

Playwright tests should use a strict fixed Vite port through `dev:e2e`; if the port is occupied, stop the existing dev server and rerun. Tests must not depend on persistent browser storage or checked-in authored-map writes. If Playwright browser binaries are missing, rerun `npx playwright install chromium`.

The test bridge is safe to leave in production bundles because it registers only when the query string explicitly requests `edhbTest=1`. It must remain read-only. If a future contributor needs mutation helpers, they must add a separate plan and explain why UI clicks cannot exercise the path.

Screenshots and videos under `plans/22-ui-refactor/` can be overwritten when improving evidence. Keep this plan and Plan 22 synchronized whenever validation status changes.

## Artifacts and Notes

Planned new files and directories:

- `plans/23-frontend-workflow-tests.md`
- `playwright.config.ts`
- `tests/commandShell.test.ts`
- `tests/e2e/frontend-workflows.spec.ts`
- `tests/e2e/helpers.ts`
- `src/frontend/testBridge.ts`
- `plans/22-ui-refactor/screenshots/after-regression-fixes/`
- `plans/22-ui-refactor/videos/after-regression-fixes/`
- `plans/22-ui-refactor/after-regression-fixes-ux-review.md`

Revision note, 2026-05-06: Initial ExecPlan created after Caleb approved the read-only bridge and turned Plan Mode off. The plan intentionally ships with Plan 22 in the same PR because it defines the tests that prevent the Plan 22 regressions from recurring.

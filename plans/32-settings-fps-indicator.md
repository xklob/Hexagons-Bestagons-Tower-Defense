# Add a Settings Menu With an FPS Toggle

This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds.

This plan follows `PLANS.md` from the repository root. It is saved at `plans/32-settings-fps-indicator.md`, using the next two-digit filename prefix only in the filename.

## Purpose / Big Picture

Issue #78 asks for a settings menu with one first setting: a toggle that displays the achieved framerate at the top-left of the game next to the `HexagonsBestagons` title. After this change, a player can open Settings during gameplay, enable or disable the FPS readout, and use the visible achieved framerate to debug browser performance without confusing it with the target 60 Hz simulation step.

## Progress

- [x] (2026-05-09T05:47:26Z) Read GitHub issue #78 and confirmed the requested behavior: add a settings menu, include one toggle for achieved framerate, and show that readout beside the game title.
- [x] (2026-05-09T05:47:26Z) Read `PLANS.md`, `DESIGN.md`, `CODESTYLE.md`, `PRODUCT.md`, `ARCHITECTURE.md`, `src/frontend/gameApp.ts`, `src/frontend/commandShell.ts`, `src/frontend/commandShellElements.ts`, `src/frontend/types.ts`, `src/frontend/styles/base.css`, `src/frontend/styles/gameplay.css`, `src/frontend/styles/responsive.css`, and existing frontend tests.
- [x] (2026-05-09T05:48:54Z) Ran `npm run coverage` before implementation: 175 tests passed; statements 95.38%, branches 90.68%, functions 98.51%, lines 95.30%.
- [x] (2026-05-09T05:51:00Z) Captured baseline gameplay screenshots and videos at desktop 1440x900, tablet 820x1180, and mobile 390x844.
- [x] (2026-05-09T06:01:00Z) Implemented the frontend-only settings controller, settings menu button, Show FPS toggle, achieved FPS readout, command-shell wiring, and responsive styling.
- [x] (2026-05-09T06:01:00Z) Added unit and Playwright coverage for settings action routing, FPS state, menu rendering, and browser-visible FPS toggling.
- [x] (2026-05-09T06:14:00Z) Updated `PRODUCT.md` and `ARCHITECTURE.md` to describe the settings menu, session-local FPS indicator, and frontend ownership boundary.
- [x] (2026-05-09T06:18:02Z) Reran `npm run coverage`: 178 tests passed; statements 95.44%, branches 90.81%, functions 98.53%, lines 95.35%. No headline metric dropped from baseline.
- [x] (2026-05-09T06:18:40Z) Ran `npm run coverage:check`; frontend, backend, and aggregate source gates passed for lines, functions, and branches.
- [x] (2026-05-09T06:21:00Z) Captured after screenshots/videos at matching desktop, tablet, and mobile viewport sizes and completed `plans/32-settings-fps-indicator/screenshot-ux-review.md`.
- [x] (2026-05-09T06:21:00Z) Ran final line-count review; no non-test source file is over its threshold, but `src/frontend/gameApp.ts` is 591 lines and should be split before another coordinator-heavy frontend feature.
- [x] (2026-05-09T06:25:33Z) Reran `npm run validate` after stopping the extra Vite dev server; typecheck, unit/tooling tests, Playwright, package build, and frontend build passed.
- [x] (2026-05-09T06:26:10Z) Ran `git diff --check`; no whitespace errors were reported.
- [x] (2026-05-09T06:27:28Z) Committed `0048f87`, pushed `codex/settings-fps-indicator`, and opened draft PR #88: https://github.com/xklob/EDHB/pull/88.

## Surprises & Discoveries

- Observation: The current gameplay top-left title is rendered by `createBrandLockup()` in `src/frontend/commandShellElements.ts`, while `CommandShell.renderTopRail()` owns the header composition and action buttons.
  Evidence: `src/frontend/commandShell.ts` replaces `#top-rail` with `createBrandLockup()` and a `.top-actions` group.
- Observation: The browser loop receives real frame deltas in `FrontendGameApp.handleTick(deltaMS)`, which is the correct source for achieved display framerate. The simulation still advances in fixed `FIXED_DT` steps.
  Evidence: `src/frontend/gameApp.ts` accumulates `deltaMS / 1000` and ticks the `RunController` with `FIXED_DT`.
- Observation: Browser automation can allow the run to advance long enough to hit a terminal overlay before screenshots on narrower layouts.
  Evidence: The first tablet after-capture showed `RUN FAILED`; the final tablet and mobile captures pause the run immediately after the first frame before opening Settings.
- Observation: Leaving a Vite dev server running while `npm run coverage` rewrites the coverage report can make the server watch and reload thousands of generated coverage files, slowing later browser validation.
  Evidence: The first `npm run validate` timed out in the Playwright phase after the dev server logged coverage-file reloads; closing agent-browser sessions, stopping the extra dev server, and removing generated `test-results` made the rerun pass in 29.7s.

## Decision Log

- Decision: Treat this as an ExecPlan-backed frontend feature because it adds a visible settings workflow and performance readout.
  Rationale: `PLANS.md` requires coverage comparison and visual evidence for frontend-visible code changes, and issue #78 changes current player-facing behavior.
  Date/Author: 2026-05-09 / Codex
- Decision: Do not run the pre-implementation `ui-mockups` Stitch workflow for this plan.
  Rationale: The issue defines a bounded addition to the existing command-shell top rail, not a new visual direction or broad layout choice. The implementation should reuse the existing compact sci-fi control language from `DESIGN.md` rather than ask the user to choose a separate mockup direction.
  Date/Author: 2026-05-09 / Codex
- Decision: Measure achieved framerate in the frontend ticker from actual browser frame `deltaMS`, smooth it over a short window, and pass formatted text into the command shell render state.
  Rationale: Achieved framerate is a frontend/browser performance value. The backend simulation should remain fixed-step and should not gain UI performance concerns.
  Date/Author: 2026-05-09 / Codex
- Decision: Put settings and FPS sampling in `src/frontend/frontendSettingsController.ts` instead of expanding `src/frontend/gameApp.ts`.
  Rationale: `gameApp.ts` was already close to the 600-line preference. A small controller keeps browser-only settings isolated and avoids pushing the coordinator over the maintainability threshold.
  Date/Author: 2026-05-09 / Codex

## Outcomes & Retrospective

Implemented issue #78 with a frontend-only settings menu, a Show FPS toggle, and a compact achieved-FPS readout beside the HexagonsBestagons title. The implementation keeps authoritative simulation timing unchanged, records product and architecture docs, and includes unit, Playwright, coverage, visual, and line-count validation. Draft PR #88 is open at https://github.com/xklob/EDHB/pull/88. The only follow-up recommendation is to split `src/frontend/gameApp.ts` before the next coordinator-heavy frontend feature because it is now 591 lines.

## Context and Orientation

EDHB is a hybrid browser game. Pixi.js renders the board in `src/frontend/boardRenderer.ts`, while DOM modules render setup and gameplay controls in `src/frontend/`. The backend simulation is authoritative and exposes snapshots through `RunController`; frontend code submits commands through public controller methods and reads snapshots for display.

Relevant files:

- `index.html` defines stable DOM regions such as `#top-rail`, `#stage-host`, `#detail-rail`, `#build-tray`, `#mobile-command-panel`, `#mobile-tabs`, and `#setup-hub`.
- `src/frontend/gameApp.ts` coordinates the Pixi app, setup hub, command shell, fixed-step ticker, and browser input. It already receives browser frame delta values in `handleTick(deltaMS)`.
- `src/frontend/commandShell.ts` owns gameplay DOM rendering and routes delegated `button[data-action]` clicks to typed callbacks.
- `src/frontend/commandShellElements.ts` owns reusable DOM construction helpers such as the brand lockup, icon buttons, status chips, section tabs, and tower cards.
- `src/frontend/types.ts` owns frontend-only render-state and view-model contracts.
- `src/frontend/styles/base.css`, `src/frontend/styles/gameplay.css`, and `src/frontend/styles/responsive.css` own the top rail, command controls, status chips, and responsive mobile gameplay layout.
- `tests/commandShell.test.ts`, `tests/frontendCoverage.test.ts`, `tests/frontendGameApp.test.ts`, and `tests/e2e/frontend-workflows.spec.ts` cover command-shell routing, frontend helper branches, app coordinator behavior, and browser workflows.

Constraints from root documents:

- `DESIGN.md` says the interface should be board-first, tactical, compact, and professional. The FPS readout and settings menu must not crowd the board, obscure gameplay, or feel like a decorative dashboard.
- `PRODUCT.md` currently describes the gameplay command shell but not a settings menu or framerate readout. If the feature ships, update it.
- `ARCHITECTURE.md` currently describes setup and command-shell ownership but not frontend-only settings state. If a new settings state boundary is added, update it.
- `CODESTYLE.md` requires file headers, comments for named functions and methods, explicit public boundary types, and a final line-count review. Hand-written non-test TypeScript, JavaScript, and similar source files should stay below 600 lines; hand-written HTML and CSS files should stay below 2000 lines. Test files may exceed 600 lines when that keeps related coverage readable.
- `PLANS.md` requires baseline and final `npm run coverage`, before/after screenshots and videos for frontend-visible work, a `review-ui-screenshots` pass, `npm run validate`, and a final code-file line-count review before completion.

## Plan of Work

First, collect the required baselines before source changes. Run `npm run coverage` and save the headline percentages here. Start the unchanged Vite frontend, then capture desktop, tablet or narrow desktop, and mobile screenshots/videos of normal gameplay showing the current top rail and mobile status layout. Save those under `plans/32-settings-fps-indicator/screenshots/` and `plans/32-settings-fps-indicator/videos/`.

Second, add frontend-only settings state. Extend `FrontendGameApp` with a small settings object that tracks whether the FPS readout is enabled and the current smoothed achieved FPS label. Compute achieved FPS from real ticker deltas in `handleTick(deltaMS)`, not from `FIXED_DT`. Keep this state outside backend snapshots because it is a browser performance/debug preference, not authoritative gameplay.

Third, extend the command-shell contract. Add settings-related fields to `CommandShellCallbacks`, `CommandShellRenderState`, and `CommandShellViewModel` so the renderer receives whether the settings menu is open, whether the FPS indicator is enabled, and the current FPS label. Add callbacks to toggle the menu and toggle FPS display. Route new `button[data-action]` values through `CommandShell.handleClick()`.

Fourth, render and style the UI. Update `createBrandLockup()` or the top-rail render path so the title can show a compact `FPS NN` readout immediately beside the title when enabled. Add a settings icon button in the top actions and a compact settings popover/menu with one toggle row. The menu should use existing panel colors, borders, typography, and spacing. On mobile, preserve the current top rail and board-first layout; the settings button should remain touchable and the FPS readout should fit beside or under the title without overlap.

Fifth, test and document. Add unit tests for settings action routing and view-model fields, app coordinator tests for toggling FPS/settings state, and Playwright workflow coverage that enables the readout and asserts it appears next to the title. Update `PRODUCT.md` and `ARCHITECTURE.md` because the current frontend capabilities and command-shell ownership change.

Finally, validate the implementation. Rerun `npm run coverage`, compare against the baseline, run `npm run coverage:check`, capture matching after screenshots/videos, inspect them with `review-ui-screenshots`, run `npm run validate`, run `git diff --check`, and run the final line-count review.

## Concrete Steps

Run all commands from `/home/caleb/EDHB`.

1. Baseline coverage:

       npm run coverage

   Record the headline percentages in `Artifacts and Notes`.

2. Baseline visual evidence:

       npm run dev

   Open the Vite URL, start gameplay, and save:

       plans/32-settings-fps-indicator/screenshots/before-desktop.png
       plans/32-settings-fps-indicator/screenshots/before-tablet.png
       plans/32-settings-fps-indicator/screenshots/before-mobile.png
       plans/32-settings-fps-indicator/videos/before-desktop.webm
       plans/32-settings-fps-indicator/videos/before-tablet.webm
       plans/32-settings-fps-indicator/videos/before-mobile.webm

3. Implement settings state, renderer wiring, and styles in `src/frontend/`.

4. Add tests:

       npm run test:unit -- tests/commandShell.test.ts tests/frontendCoverage.test.ts tests/frontendGameApp.test.ts
       npm run test:e2e -- tests/e2e/frontend-workflows.spec.ts

5. Final coverage and gates:

       npm run coverage
       npm run coverage:check

6. Final visual evidence:

       npm run dev

   Save matching after artifacts:

       plans/32-settings-fps-indicator/screenshots/after-desktop.png
       plans/32-settings-fps-indicator/screenshots/after-tablet.png
       plans/32-settings-fps-indicator/screenshots/after-mobile.png
       plans/32-settings-fps-indicator/videos/after-desktop.webm
       plans/32-settings-fps-indicator/videos/after-tablet.webm
       plans/32-settings-fps-indicator/videos/after-mobile.webm

   Then write the screenshot review to `plans/32-settings-fps-indicator/screenshot-ux-review.md`.

7. Final validation:

       npm run validate
       git diff --check

8. Line-count review:

       { rg --files src dev scripts -g '*.ts' -g '*.tsx' -g '*.js' -g '*.jsx' -g '*.mjs' -g '*.css' -g '*.html'; printf '%s\n' index.html vite.config.ts vitest.config.ts; } | sort -u | xargs wc -l | sort -nr

   Record over-limit non-test files and changed files near their thresholds.

## Validation and Acceptance

The feature is accepted when:

- During gameplay, a Settings control is visible in the top rail and opens a compact settings menu.
- The menu has one setting for the FPS indicator, presented as an obvious on/off control.
- With the setting enabled, a compact achieved FPS readout appears at the top-left beside `HexagonsBestagons`.
- With the setting disabled, the readout disappears.
- The readout uses actual browser frame timing, not the fixed target simulation timestep.
- Desktop, tablet or narrow desktop, and mobile screenshots show no overlap, clipping, awkward spacing, unreadable text, hidden affordance, or board-obscuring menu behavior.
- Relevant tests pass, final coverage is recorded and does not drop significantly, `npm run coverage:check` passes, and `npm run validate` passes.
- `PRODUCT.md` and `ARCHITECTURE.md` accurately describe the new settings menu and frontend-only FPS indicator ownership.

## Idempotence and Recovery

The feature is frontend-only and can be safely retried by rerunning tests and browser captures. If the dev server remains running after capture, stop it and confirm the port no longer serves the app. If screenshot capture fails, leave the implementation intact, rerun `npm run dev`, and recapture the missing artifact paths. If coverage drops meaningfully, add targeted frontend tests before marking this plan complete.

## Artifacts and Notes

Baseline coverage:

    npm run coverage
    Test Files  15 passed (15)
    Tests  175 passed (175)
    Statements 95.38%; Branches 90.68%; Functions 98.51%; Lines 95.30%

Final coverage:

    npm run coverage
    Test Files  15 passed (15)
    Tests  178 passed (178)
    Statements 95.44%; Branches 90.81%; Functions 98.53%; Lines 95.35%

Coverage comparison:

    Baseline -> final statements: 95.38% -> 95.44%
    Baseline -> final branches:   90.68% -> 90.81%
    Baseline -> final functions:  98.51% -> 98.53%
    Baseline -> final lines:      95.30% -> 95.35%

Coverage gates:

    npm run coverage:check
    src/frontend: lines 95.41%, functions 98.73%, branches 90.37%
    src/backend: lines 95.25%, functions 98.11%, branches 91.56%
    src: lines 95.36%, functions 98.54%, branches 90.81%

Baseline visual artifacts:

    plans/32-settings-fps-indicator/screenshots/before-desktop.png
    plans/32-settings-fps-indicator/screenshots/before-tablet.png
    plans/32-settings-fps-indicator/screenshots/before-mobile.png
    plans/32-settings-fps-indicator/videos/before-desktop.webm
    plans/32-settings-fps-indicator/videos/before-tablet.webm
    plans/32-settings-fps-indicator/videos/before-mobile.webm

Final visual artifacts:

    plans/32-settings-fps-indicator/screenshots/after-desktop.png
    plans/32-settings-fps-indicator/screenshots/after-tablet.png
    plans/32-settings-fps-indicator/screenshots/after-mobile.png
    plans/32-settings-fps-indicator/videos/after-desktop.webm
    plans/32-settings-fps-indicator/videos/after-tablet.webm
    plans/32-settings-fps-indicator/videos/after-mobile.webm
    plans/32-settings-fps-indicator/screenshot-ux-review.md

Focused validation so far:

    npm run typecheck
    tsc -p tsconfig.json --noEmit

    npm run test:unit -- tests/commandShell.test.ts tests/frontendCoverage.test.ts tests/frontendGameApp.test.ts
    Test Files  3 passed (3)
    Tests  45 passed (45)

    npm run test:e2e -- tests/e2e/frontend-workflows.spec.ts
    7 passed

Final validation:

    npm run validate
    Test Files  15 passed (15)
    Tests  178 passed (178)
    tooling tests 12 passed
    Playwright 7 passed
    package build passed
    frontend build passed

    git diff --check
    no output

Line-count review:

    591 src/frontend/gameApp.ts
    578 src/backend/game/types.ts
    514 src/frontend/styles/gameplay.css
    483 src/frontend/setupController.ts
    452 src/frontend/styles/setup.css
    451 src/frontend/commandShell.ts

No hand-written non-test TypeScript, JavaScript, CSS, or HTML file is over the repo threshold. The changed `src/frontend/gameApp.ts` file is 591 lines, which is under but close to the 600-line preference. Because this work already extracted settings behavior to `src/frontend/frontendSettingsController.ts`, no additional split is included here. Recommendation: before adding another coordinator-heavy frontend feature, split `FrontendGameApp` further by moving screen transition, command-shell callback wiring, or run lifecycle helpers into a focused module.

## Interfaces and Dependencies

No new runtime dependency is expected. Use existing Pixi/Vite/browser APIs and DOM rendering helpers.

Expected frontend contract additions:

- `CommandShellCallbacks` gains `toggleSettingsMenu()` and `toggleFpsIndicator()`.
- `CommandShellRenderState` gains a frontend settings state with `menuOpen`, `showFps`, and `fpsLabel`.
- `CommandShellViewModel` gains a matching presentation model for top-rail rendering.
- `FrontendGameApp` owns the browser-only settings state and computes achieved FPS from ticker delta milliseconds.

## Revision Notes

- 2026-05-09: Created the plan after issue and code inspection so implementation can proceed with coverage and visual-evidence baselines.
- 2026-05-09: Recorded baseline coverage and baseline browser evidence before implementation edits.
- 2026-05-09: Recorded implementation progress, the narrow-layout capture issue, and the controller extraction decision.
- 2026-05-09: Recorded final coverage comparison, coverage gates, after evidence, screenshot review, and line-count review.
- 2026-05-09: Recorded final validation, the dev-server watcher slowdown, and the completed implementation outcome.
- 2026-05-09: Recorded the pushed branch and draft PR #88 so the plan is complete.

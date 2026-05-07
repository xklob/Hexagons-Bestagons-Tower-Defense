# New Game Hub

This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds.

This plan follows `PLANS.md` from the repository root. It is saved at `plans/26-new-game-hub.md`; the numeric prefix appears only in the filename. The plan artifact directory is `plans/26-new-game-hub/`.

## Purpose / Big Picture

GitHub issue #62 asks for an explicit start, settings, and new-game screen that appears when the browser app first loads. After this work, a player should open `npm run dev` and land on a purpose-built game hub where they can choose generated map settings, pick an authored map, import or save authored map JSON where available, or enter the existing map editor. Starting a game transitions from that hub to the existing playable board and command shell. The gameplay sidebar no longer contains a Setup tab.

This matters because setup and authoring are currently squeezed into the in-game command shell. Moving setup to a first screen makes the play surface cleaner, gives editor entry a clear home, and makes reset/new-game behavior easier to understand.

## Progress

- [x] (2026-05-07T17:25:51Z) Read issue #62 from `xklob/EDHB` and confirmed it is an open frontend feature request.
- [x] (2026-05-07T17:25:51Z) Read `PLANS.md`, `DESIGN.md`, `CODESTYLE.md`, `PRODUCT.md`, `ROADMAP.md`, `ARCHITECTURE.md`, `.agents/skills/ui-mockups/SKILL.md`, and the current frontend setup and command-shell files.
- [x] (2026-05-07T17:25:51Z) Confirmed user decisions: use a full Game Hub, include current setup features only, and make Reset return to setup.
- [x] (2026-05-07T17:27:30Z) Ran `npm run coverage` before UI source edits and recorded headline coverage.
- [x] (2026-05-07T17:31:00Z) Captured baseline desktop, narrow/tablet, and mobile screenshots plus a setup-to-start-to-reset video before UI source edits.
- [x] (2026-05-07T17:34:00Z) Generated four Stitch mockup options under `plans/26-new-game-hub/mockups/`.
- [x] (2026-05-07T17:34:00Z) Presented round-one mockups and stopped before source edits.
- [x] (2026-05-07T17:50:00Z) Archived round-one mockups under `plans/26-new-game-hub/mockups/round-1/`, revised the prompt with stricter functional requirements, and reran Stitch using `before-desktop-setup.png` as a style reference.
- [x] (2026-05-07T17:50:00Z) Presented round-two mockups and stopped before source edits.
- [x] (2026-05-07T17:58:00Z) Archived round-two mockups under `plans/26-new-game-hub/mockups/round-2/`, revised the prompt toward a simple centered main-menu screen, and generated four round-three Stitch options without the desktop screenshot reference.
- [x] (2026-05-07T17:58:00Z) Presented round-three mockups and stopped before source edits.
- [x] (2026-05-07T17:55:54Z) Recorded the approved direction in `plans/26-new-game-hub/mockups/decision.md`: round-three option-04 for desktop, with round-three option-01's stacked button scale for mobile.
- [x] (2026-05-07T18:15:52Z) Implemented the approved setup hub, moved setup/editor controls out of the gameplay command shell, removed the gameplay Start button, and made Reset return to the setup hub.
- [x] (2026-05-07T18:15:52Z) Updated unit and Playwright coverage for first-load hub behavior, setup routing, start transition, no setup tab, and reset-to-setup.
- [x] (2026-05-07T18:15:52Z) Updated `README.md`, `PRODUCT.md`, `ARCHITECTURE.md`, and `DESIGN.md` for the new setup-hub/gameplay-shell split.
- [x] (2026-05-07T18:15:52Z) Ran `npm run typecheck`, focused frontend unit tests, and `npm run test:e2e`; all passed.
- [x] (2026-05-07T18:25:07Z) Captured after screenshots/video and completed the `review-ui-screenshots` inspection with no blocking findings.
- [x] (2026-05-07T18:25:07Z) Reran `npm run coverage`; coverage remained above threshold with no 2-point headline drop.
- [x] (2026-05-07T18:25:07Z) Ran `npm run coverage:check`, `npm run validate`, `git diff --check`, a final `npm run typecheck` after comment-only line-count cleanup, and the code-file line-count review; all required checks passed.
- [x] (2026-05-07T19:19:57Z) Follow-up: ran `npm run coverage` before changing the editor screen; headline coverage was unchanged from plan completion at 95.15% statements, 90.86% branches, 99.39% functions, and 95.04% lines.
- [x] (2026-05-07T19:20:56Z) Follow-up: refactored the map editor setup panel from a centered overlay into a right-side desktop panel, with mobile using a bottom dock so the board remains visible.
- [x] (2026-05-07T19:28:33Z) Follow-up: captured desktop, narrow, and mobile editor screenshots plus a short editor workflow video, inspected them with the screenshot-review checklist, and reran coverage, coverage gates, validation, and line-count review.

## Surprises & Discoveries

- Observation: `src/frontend/gameApp.ts` is already close to the repository's 600-line non-test TypeScript preference.
  Evidence: `wc -l src/frontend/gameApp.ts` reported `553` lines during planning. The implementation should keep new hub rendering and view-model logic in focused modules instead of expanding `gameApp.ts` into a large screen-state owner.
- Observation: The current setup UI is a real command-shell section, not a simple tab label.
  Evidence: `src/frontend/commandShellElements.ts` exports `COMMAND_SHELL_SECTIONS` with `setup`, `build`, `target`, and `intel`; `src/frontend/commandShell.ts` renders setup into the desktop detail rail and mobile command panel when that section is active.
- Observation: `SetupController` already owns most state needed by a start screen.
  Evidence: `src/frontend/setupController.ts` tracks generated shape/radius, authored catalog selection, editor draft, editor tool, validation messages, project save/delete capability, and conversion from setup selection into a fresh `GameState`.
- Observation: Two generated Stitch options are not implementation-worthy as-is.
  Evidence: `option-01.png` is essentially only a large hex mark, and `option-04.png` leaves most of the screen blank. `option-02.png` and `option-03.png` contain useful layout ideas, with `option-02` closest to EDHB's tactical command-shell direction.
- Observation: The first round-two Stitch call failed transiently, but a retry succeeded with the faster model.
  Evidence: `npm run stitch:mockups ... --model GEMINI_3_PRO` failed with `Tool Call Failed [generate_screen_from_text]: The service is currently unavailable.` Retrying the same prompt/reference with `--model GEMINI_3_FLASH` generated four options.
- Observation: Using the current desktop setup screenshot as a reference pushed Stitch back toward rails, sidebars, and tactical dashboard layouts.
  Evidence: Round two produced options with left rails, right rails, top labels, and dense command surfaces. The user rejected that direction and requested a simpler centered main menu, so round three intentionally omitted the reference screenshot.
- Observation: The map editor usability issue was styling-driven rather than a setup-controller or backend issue.
  Evidence: `.edhb-shell.is-setup-screen .battlefield canvas` dimmed the canvas for every setup panel, and `.setup-hub.is-editor` reused the centered secondary-panel overlay even though editor tools need the board to stay readable and clickable.

## Decision Log

- Decision: The first screen will be a full Game Hub rather than a small modal or two-step picker.
  Rationale: The issue asks for an explicit start/settings/new-game screen, and the user selected the Game Hub option during planning.
  Date/Author: 2026-05-07 / Caleb and Codex.
- Decision: The v1 hub includes only the current setup/editor features and does not add new gameplay settings such as starting money, lives, or wave options.
  Rationale: The user selected "Current Setup Only"; adding gameplay settings would require new backend setup configuration and broaden the issue.
  Date/Author: 2026-05-07 / Caleb and Codex.
- Decision: Reset returns to the setup hub instead of preserving the currently locked map.
  Rationale: The user selected "Reset Opens Setup"; this gives the explicit new-game screen a clear in-app return path.
  Date/Author: 2026-05-07 / Caleb and Codex.
- Decision: Use `.agents/skills/ui-mockups/SKILL.md` and stop for user approval before UI source edits.
  Rationale: This is a substantial frontend presentation change and the user explicitly asked to mock up the UI with Stitch and approve or pick mockups before proceeding.
  Date/Author: 2026-05-07 / Caleb and Codex.
- Decision: Implement from round-three option-04 for desktop, using round-three option-01's stacked button scale for mobile.
  Rationale: The user rejected dashboard-like mockups and approved a simple centered main-menu direction with large rectangular buttons and no sidebars, top bars, bottom bars, or distracting edge controls on the first screen.
  Date/Author: 2026-05-07 / Caleb and Codex.
- Decision: Do not run another Stitch round for the map editor follow-up.
  Rationale: The user identified a concrete functional defect and explicitly doubted more mockups were necessary; the fix preserves the approved main menu while making only the editor tool surface a sidebar.
  Date/Author: 2026-05-07 / Caleb and Codex.

## Outcomes & Retrospective

The approved setup hub now owns first-screen start, generated settings, authored-map selection, editor entry, and setup utilities. The gameplay command shell exposes build, target, and intel sections only, with pause/reset controls during gameplay and Reset returning to the setup hub. The implementation added focused setup-hub tests, updated coordinator and command-shell tests, and updated Playwright workflows for desktop/mobile startup, start transition, no setup tab, and reset-to-setup. Browser screenshots and video show the approved simple centered menu direction on desktop, narrow, and mobile, plus matching gameplay behavior after start.

Follow-up editor-screen review found that the map editor panel blocked the board and inherited setup-screen canvas dimming. The editor controls now live in an edge panel on desktop, fall back to a bottom dock on mobile, and leave the map bright while editing.

## Context and Orientation

The browser frontend is a hybrid UI. Pixi.js draws the battlefield canvas through `src/frontend/boardRenderer.ts`. DOM code draws command panels and buttons through `src/frontend/commandShell.ts`, `src/frontend/commandShellElements.ts`, `src/frontend/commandShellState.ts`, `src/frontend/commandShellFormatters.ts`, and `src/frontend/styles.css`. The thin browser startup file is `src/frontend/main.ts`, which initializes Pixi into `#stage-host` from `index.html` and creates `FrontendGameApp`.

`FrontendGameApp` in `src/frontend/gameApp.ts` coordinates browser state: the public backend `RunController`, the setup controller, selected tile, selected tower type, pause state, pointer events, Pixi rendering, and command-shell callbacks. The backend remains authoritative. Frontend code should enqueue public commands such as `startRun`, `buildTower`, `upgradeTower`, `sellTower`, `convertWall`, and `setTowerTargetMode`, then render the resulting `RunSnapshot`; it must not mutate backend internals.

`SetupController` in `src/frontend/setupController.ts` is frontend-only setup state. It owns generated map settings, authored project/session catalog state, editor draft state, editor tool, setup validation messages, local project save/delete capability, and the selected map that is locked when a game starts. Existing setup actions already return enough information to rebuild a preview run or display notices.

The current command shell treats setup as an in-game section. `COMMAND_SHELL_SECTIONS` currently includes `setup`, and `CommandShell` renders setup controls into the desktop right rail and mobile bottom panel. Issue #62 changes that durable workflow: setup belongs on the app's first screen, while gameplay should expose only build, target, and intel command sections.

Root control documents constrain the work. `DESIGN.md` requires a tactical, readable, board-first strategy interface with compact controls, deliberate spacing, professional screenshot review, and no marketing-page treatment for the playable surface. `PRODUCT.md` describes current user-visible behavior and must change because the first-run workflow and sidebar setup behavior change. `ARCHITECTURE.md` describes module ownership and frontend interaction flow and must change because setup will move out of `CommandShell` and into a first-screen hub. `README.md` must change where it explains how to run and use the browser frontend. `ROADMAP.md` likely remains unchanged unless implementation changes future priorities. `CODESTYLE.md` likely remains unchanged unless implementation discovers a new style rule; it still requires comments, focused modules, coverage comparison, and line-count review.

## Plan of Work

First, capture baselines before UI source edits. Run `npm run coverage` and record the headline percentages here. Start `npm run dev`, capture desktop, narrow/tablet, and mobile screenshots of the current initial setup screen, plus a short video showing setup to Start to gameplay Reset. These artifacts prove the starting point and satisfy the frontend-visible ExecPlan rules.

Second, generate pre-implementation UI mockups. Create `plans/26-new-game-hub/mockups/feature-prompt.md` describing the Game Hub outcome, current setup-only scope, Reset-to-setup behavior, desktop and mobile needs, and EDHB design constraints. Load `.env` in the same shell if it exists, without printing secrets, then run `npm run stitch:mockups -- --plan 26-new-game-hub --prompt-file plans/26-new-game-hub/mockups/feature-prompt.md --variants 4 --device AGNOSTIC`. If credentials are unavailable, record that limitation in this plan and stop rather than fabricating mockups. If generation succeeds, inspect `plans/26-new-game-hub/mockups/index.html`, `index.md`, the option PNGs, and option notes, then present the preview link and wait for the user's selected or hybrid direction.

Third, after the user selects a mockup direction, record the decision in `plans/26-new-game-hub/mockups/decision.md` and update this plan's `Decision Log`, `Progress`, and implementation notes. Only then begin UI source edits.

Fourth, add a focused Game Hub DOM surface. Use existing styling and helper patterns, but do not make `src/frontend/gameApp.ts` carry all new rendering logic. A likely shape is a new `src/frontend/setupHub.ts` renderer plus small helper/view-model functions if needed. The hub should render the approved layout and route these setup callbacks: choose setup mode, choose map shape, change radius, cycle authored maps, choose editor tool, copy JSON, import JSON, save project map, delete project map, enter editor mode, and start game. It should show the current preview board through Pixi when appropriate, including editor mode board interactions.

Fifth, update the app coordinator. Add explicit screen state such as `setup` and `gameplay` inside `FrontendGameApp` or a small helper owned by it. On initial load, render the setup hub and a preview board. On Start, validate and lock the active setup selection, replace the `RunController` for that selection, enqueue `startRun`, transition to gameplay, and render the command shell without setup. On Reset, return to the setup hub with setup unlocked and a fresh preview based on the current setup selection. If a run is paused, reset should still return to setup and stop the ticker-driven run state. Editor pointer input should remain available only while setup is unlocked and the setup mode is `edit`.

Sixth, remove setup from the gameplay command shell. Update `src/frontend/types.ts`, `src/frontend/commandShellElements.ts`, `src/frontend/commandShell.ts`, `src/frontend/commandShellState.ts`, and `src/frontend/styles.css` so command sections are build, target, and intel only. Move setup action parsing and rendering to the new hub surface. The gameplay shell should not render setup controls after start, and mobile tabs should not include Setup.

Seventh, update tests. Keep pure command-shell tests focused on gameplay sections and button routing. Add hub tests for setup routing and screen transitions. Update `tests/frontendGameApp.test.ts` for initial setup screen, start transition, editor mode, and Reset-to-setup. Update Playwright tests in `tests/e2e/frontend-workflows.spec.ts` so they drive the real first-screen hub, confirm no setup tab exists in gameplay, and verify the Reset-to-setup behavior. Browser tests may continue using the read-only `?edhbTest=1` bridge only for observation and tile coordinate translation.

Eighth, update root docs. `README.md` should describe the first-run hub and the fact that gameplay tabs no longer include setup. `PRODUCT.md` should describe current user-visible Game Hub behavior, current setup-only scope, editor entry, and Reset-to-setup. `ARCHITECTURE.md` should describe the new setup hub module and adjusted frontend interaction flow. `DESIGN.md` should capture any stable design rule from the selected mockup direction if it affects future first-screen or mode-selection patterns.

Finally, complete validation. Capture after screenshots and a workflow video at matching viewports, inspect them with `review-ui-screenshots`, rerun coverage, compare against the baseline, run `npm run coverage:check`, `npm run validate`, `git diff --check`, and the code-file line-count review. If a changed non-test file crosses or nears its limit in a way that creates maintainability risk, recommend a refactor, split, helper extraction, stylesheet split, or library addition and wait for explicit user approval before implementing that follow-up.

## Concrete Steps

Run all commands from `/home/caleb/EDHB` unless a step explicitly says otherwise.

1. Run the coverage baseline before UI source edits:

       npm run coverage

   Record the headline lines, functions, branches, and statements percentages in `Artifacts and Notes`.

2. Start the unchanged browser app:

       npm run dev

   Keep the dev server running while capturing baseline visual artifacts.

3. Use the local browser workflow from `.agents/skills/agent-browser/SKILL.md` to capture baseline evidence. Save at least these files:

       plans/26-new-game-hub/screenshots/before-desktop-setup.png
       plans/26-new-game-hub/screenshots/before-narrow-setup.png
       plans/26-new-game-hub/screenshots/before-mobile-setup.png
       plans/26-new-game-hub/videos/before-setup-start-reset.webm

   The video should show initial setup controls, starting a run, the gameplay command shell, and the current Reset behavior before this change.

4. Create the Stitch feature prompt:

       plans/26-new-game-hub/mockups/feature-prompt.md

   The prompt should ask for a tactical game hub, not a marketing landing page. It should include a generated-map panel, authored-map panel, editor entry, prominent Start Game action, visible project/local-dev map actions where appropriate, and responsive desktop/mobile composition.

5. Run Stitch mockups after loading local credentials when present:

       set -a
       [ ! -f .env ] || . ./.env
       set +a
       npm run stitch:mockups -- --plan 26-new-game-hub --prompt-file plans/26-new-game-hub/mockups/feature-prompt.md --variants 4 --device AGNOSTIC

   If credentials are missing, record the error and stop for the user. If generation succeeds, inspect `plans/26-new-game-hub/mockups/index.html`, `plans/26-new-game-hub/mockups/index.md`, option PNGs, option HTML files, and option notes.

6. Present the generated mockups to the user and stop for a selected or hybrid direction. On WSL, use the preview URL that points through `file://wsl.localhost/...`.

7. After selection, write `plans/26-new-game-hub/mockups/decision.md`, then update this ExecPlan to record the decision and continue with source edits.

8. Implement source changes in focused slices, running targeted checks after each useful slice:

       npm run typecheck
       npm run test:unit -- tests/commandShell.test.ts tests/frontendGameApp.test.ts tests/frontendHelpers.test.ts
       npm run test:e2e

9. Capture after evidence at matching interaction points:

       plans/26-new-game-hub/screenshots/after-desktop-hub.png
       plans/26-new-game-hub/screenshots/after-desktop-gameplay.png
       plans/26-new-game-hub/screenshots/after-narrow-hub.png
       plans/26-new-game-hub/screenshots/after-mobile-hub.png
       plans/26-new-game-hub/videos/after-hub-start-reset.webm

   Run `.agents/skills/review-ui-screenshots/SKILL.md` against the before and after screenshots and record the review summary here.

10. Run final validation:

       npm run coverage
       npm run coverage:check
       npm run validate
       git diff --check

11. Run the code-file line-count review:

       { rg --files src dev scripts -g '*.ts' -g '*.tsx' -g '*.js' -g '*.jsx' -g '*.mjs' -g '*.css' -g '*.html'; printf '%s\n' index.html vite.config.ts vitest.config.ts; } | sort -u | xargs wc -l | sort -nr

   Record any over-limit or near-limit changed non-test files in `Artifacts and Notes`.

## Validation and Acceptance

The implemented feature is accepted when a human can run `npm run dev`, open the Vite URL, and see a start/settings hub as the first screen. The hub must let the user choose generated map settings, choose authored maps, use current JSON/project-map setup actions where available, enter editor mode, edit the preview map with existing editor tools, and start the run. Starting the run must transition to the gameplay board and command shell. The gameplay shell must not include a Setup tab on desktop or mobile. Pressing Reset must return to the setup hub instead of doing an in-place same-map reset.

Automated acceptance requires Vitest coverage for the new hub/view-model/coordinator behavior, updated command-shell tests proving setup is absent from gameplay sections, and Playwright coverage for first-load hub behavior, Start transition, editor entry, and Reset-to-setup. `npm run validate` must pass. `npm run coverage` must be recorded before and after; if headline coverage drops by at least 2 percentage points or if changed frontend areas lose meaningful coverage, add tests before completion. `npm run coverage:check` must pass before completion.

Visual acceptance requires before and after screenshots and videos saved under `plans/26-new-game-hub/`, plus a `review-ui-screenshots` inspection. The review must check desktop, narrow/tablet, and mobile layouts for spacing, alignment, text fit, clipping, obvious overlap, disabled state readability, board visibility, editor affordances, Start/Reset prominence, and whether the result meets the tactical EDHB quality bar in `DESIGN.md`.

Documentation acceptance requires `README.md`, `PRODUCT.md`, and `ARCHITECTURE.md` to match the implemented workflow. `DESIGN.md` should change only if the selected mockup direction creates durable design guidance for future first-screen or mode-selection UI. `ROADMAP.md` should remain untouched unless implementation changes future priority or scope.

## Idempotence and Recovery

The coverage, test, build, and validation commands are safe to rerun. The browser screenshots and videos may be overwritten only when repeating the same named capture intentionally; otherwise add a new descriptive suffix and record it in this plan. The Stitch command writes to `plans/26-new-game-hub/mockups/`; rerunning it can replace option files, so record when a rerun happens and why. If Stitch credentials are missing, do not create fake options. Record the limitation and ask the user whether to provide credentials, approve an offline hand mockup plan, or defer mockups.

If UI implementation reveals that `src/frontend/gameApp.ts` or another non-test source file needs to exceed the file-size preference, stop at the line-count review recommendation. Do not split files or add libraries as an unapproved follow-up.

## Artifacts and Notes

Issue inspected:

    #62 [feat] [frontend] add setup/new game screen instead of using "setup" tab on game/level screen
    URL: https://github.com/xklob/EDHB/issues/62
    Summary: load an explicit start/settings/new game screen on app startup, allow settings for the game about to start, include an option to enter editor mode, and remove the setup tab from the sidebar.

Current line-count context before source edits:

    src/frontend/gameApp.ts: 553 lines
    src/frontend/commandShell.ts: 378 lines
    src/frontend/commandShellElements.ts: 322 lines
    src/frontend/commandShellState.ts: 260 lines
    src/frontend/setupController.ts: 478 lines
    src/frontend/styles.css: 1016 lines
    index.html: 30 lines

Coverage baseline:

    Command: npm run coverage
    Result: 10 test files passed, 136 tests passed
    Statements: 95.89% (2125/2216)
    Branches: 91.58% (1328/1450)
    Functions: 99.58% (475/477)
    Lines: 95.8% (2056/2146)

Mockup artifacts:

    Preview: file://wsl.localhost/Ubuntu-24.04/home/caleb/EDHB/plans/26-new-game-hub/mockups/index.html
    Text index: plans/26-new-game-hub/mockups/index.md
    Prompt: plans/26-new-game-hub/mockups/feature-prompt.md
    Stitch prompt: plans/26-new-game-hub/mockups/stitch-prompt.md
    Option 01: plans/26-new-game-hub/mockups/option-01.png
    Option 02: plans/26-new-game-hub/mockups/option-02.png
    Option 03: plans/26-new-game-hub/mockups/option-03.png
    Option 04: plans/26-new-game-hub/mockups/option-04.png
    Decision template: plans/26-new-game-hub/mockups/decision.md
    Round-one archive: plans/26-new-game-hub/mockups/round-1/
    Round-two archive: plans/26-new-game-hub/mockups/round-2/

Browser baseline artifacts:

    plans/26-new-game-hub/screenshots/before-desktop-setup.png
    plans/26-new-game-hub/screenshots/before-narrow-setup.png
    plans/26-new-game-hub/screenshots/before-mobile-setup.png
    plans/26-new-game-hub/videos/before-setup-start-reset.webm

Implementation validation:

    npm run typecheck
    Result: passed
    npm run test:unit -- tests/commandShell.test.ts tests/setupHub.test.ts tests/frontendGameApp.test.ts tests/frontendHelpers.test.ts
    Result: 4 test files passed, 30 tests passed
    npm run test:e2e
    Result: 6 tests passed
    npm run coverage
    Result: 11 test files passed, 140 tests passed
    Statements: 95.15% (2179/2290)
    Branches: 90.86% (1343/1478)
    Functions: 99.39% (490/493)
    Lines: 95.04% (2109/2219)
    npm run coverage:check
    Result: passed frontend, backend, and aggregate src 90% gates
    npm run validate
    Result: passed typecheck, unit/tooling tests, Playwright E2E, package build, and frontend build
    git diff --check
    Result: passed
    Final comment-only cleanup check: npm run typecheck passed

Coverage comparison:

    Statements: 95.89% before to 95.15% after, down 0.74 percentage points
    Branches: 91.58% before to 90.86% after, down 0.72 percentage points
    Functions: 99.58% before to 99.39% after, down 0.19 percentage points
    Lines: 95.80% before to 95.04% after, down 0.76 percentage points
    No headline metric dropped by 2 percentage points, and changed frontend areas remain covered by focused unit and Playwright tests.

Browser after artifacts:

    plans/26-new-game-hub/screenshots/after-desktop-hub.png
    plans/26-new-game-hub/screenshots/after-desktop-gameplay.png
    plans/26-new-game-hub/screenshots/after-narrow-hub.png
    plans/26-new-game-hub/screenshots/after-mobile-hub.png
    plans/26-new-game-hub/screenshots/after-desktop-settings.png
    plans/26-new-game-hub/screenshots/after-desktop-editor.png
    plans/26-new-game-hub/screenshots/after-mobile-settings.png
    plans/26-new-game-hub/videos/after-hub-start-reset.webm
    plans/26-new-game-hub/screenshots/after-editor-sidebar-desktop.png
    plans/26-new-game-hub/screenshots/after-editor-sidebar-narrow.png
    plans/26-new-game-hub/screenshots/after-editor-dock-mobile.png
    plans/26-new-game-hub/videos/after-editor-sidebar-workflow.webm

Screenshot UX Review:

    Reviewed before desktop/narrow/mobile setup screenshots, after desktop/narrow/mobile hub screenshots, after desktop gameplay, after desktop settings, after desktop editor, after mobile settings, and after-hub-start-reset video.
    Viewports inspected: desktop 1440x900, narrow/tablet 900x800, mobile 390x844.
    Findings: no blocking or obvious quality-bar findings. The first screen is centered with no top bar, sidebar, or bottom chrome; large rectangular buttons fit on desktop and mobile; secondary settings and editor panels fit without clipping; gameplay shell shows build/target/intel only with pause/reset controls; reset returns to the setup hub.
    Fixes made during review: captured additional secondary-panel screenshots for settings and editor states; no source fixes were required from the review.
    Deferred issues: none.

Follow-up implementation validation:

    npm run typecheck
    Result: passed
    npm run test:unit -- tests/setupHub.test.ts tests/frontendGameApp.test.ts
    Result: 2 test files passed, 13 tests passed
    npm run test:e2e
    Result: 6 tests passed
    npm run coverage
    Result: 11 test files passed, 140 tests passed
    Statements: 95.12% (2187/2299)
    Branches: 90.90% (1349/1484)
    Functions: 99.19% (491/495)
    Lines: 95.01% (2117/2228)
    npm run coverage:check
    Result: passed frontend, backend, and aggregate src 90% gates
    npm run validate
    Result: passed typecheck, unit/tooling tests, Playwright E2E, package build, and frontend build
    git diff --check
    Result: passed

Follow-up coverage comparison:

    Statements: 95.15% before to 95.12% after, down 0.03 percentage points
    Branches: 90.86% before to 90.90% after, up 0.04 percentage points
    Functions: 99.39% before to 99.19% after, down 0.20 percentage points
    Lines: 95.04% before to 95.01% after, down 0.03 percentage points
    No headline metric dropped by 2 percentage points, and the changed editor layout behavior is covered by Playwright and setup-hub unit assertions.

Follow-up screenshot UX review:

    Reviewed `after-editor-sidebar-desktop.png`, `after-editor-sidebar-narrow.png`, `after-editor-dock-mobile.png`, and `after-editor-sidebar-workflow.webm`.
    Viewports inspected: desktop 1440x900, narrow/tablet 900x800, mobile 390x844.
    Findings: no blocking or obvious quality-bar findings. The desktop and narrow editor controls are a true right-side panel with the Pixi board resized to the remaining space; the map is bright and no longer clipped or hidden behind the controls. The mobile editor uses a compact bottom dock with all editor actions visible while the board remains above it.
    Fixes made during review: after the first desktop capture showed the goal tile clipped behind the right rail, `FrontendGameApp` now applies the editor layout class before Pixi renders and resizes the app when setup layout changes.
    Deferred issues: none.

Final line-count review:

    src/frontend/styles.css: 1386 lines, under the 2000-line CSS preference
    src/frontend/gameApp.ts: 599 lines, under the 600-line non-test TypeScript preference after removing redundant self-explanatory comments
    src/backend/game/types.ts: 595 lines, under the 600-line non-test TypeScript preference and unchanged by this plan
    src/frontend/setupHub.ts: 339 lines
    src/frontend/commandShell.ts: 293 lines
    src/frontend/types.ts: 189 lines

## Interfaces and Dependencies

No new runtime dependency is planned. Use the existing DOM, Pixi.js, Vite, Playwright, Vitest, and Stitch tooling.

At the end of implementation, there should be a focused setup hub renderer or equivalent module under `src/frontend/`, with explicit comments explaining that it renders pre-run setup and routes setup actions back to `FrontendGameApp`. It should consume view state derived from `SetupController` and `RunSnapshot`; it should not create backend commands directly.

`CommandShellSection` in `src/frontend/types.ts` should no longer include `setup`. `CommandShell` should render gameplay command sections only. Setup and editor controls should be owned by the new hub surface.

`FrontendGameApp` should expose, at most, read-only screen state through `FrontendGameAppTestState` for Playwright assertions. Any test bridge addition must remain read-only. Tests must still drive gameplay through DOM buttons and canvas clicks.

The reset callback should transition to setup hub state, clear running state, unlock or recreate setup selection as needed, and render a fresh preview from the current setup state. It should not mutate backend gameplay through private state access.

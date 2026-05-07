# Controls-First Sci-Fi UI Refactor

This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds.

This plan follows `PLANS.md` in the repository root. It is saved at `plans/22-ui-refactor.md`, using the next available two-digit filename after `20` and `21` were reserved by concurrent plans. The number appears only in the filename, not in this title.

## Purpose / Big Picture

Issue #48 asks for a comprehensive UX review and a possible UI refactor that can support EDHB's current browser game surface and near-term feature growth. After this plan is complete, EDHB should have a selected, evidence-backed visual and interaction direction for a minimal top-down sci-fi tower-defense UI, plus an implementation path that makes dense tower controls, upgrades, sidegrades, walls, enemy intel, and future arsenal screens easier to understand.

The desired visual target is a minimal sci-fi style influenced by geoDefense Swarm and Colony Defense: dark top-down battlefield, clean geometric paths, neon tower and enemy signals, high battlefield readability, and compact command surfaces. The final UI must remain top-down. It must not become isometric, 3D, decorative, or marketing-like.

## Progress

- [x] (2026-05-06T16:26:58Z) Read issue #48 and linked feature issues #25, #36, and #37 during planning. Issue #48 requests a systematic current UX review, Stitch mockup options, extensive user feedback, and a refactor plan that accounts for future UI-heavy features.
- [x] (2026-05-06T16:26:58Z) Inspected the current frontend architecture: `index.html` exposes only `#stage-host`, `src/frontend/main.ts` mounts a single Pixi canvas, and visible UI currently routes through `HudRenderer` and `HudControlSet`.
- [x] (2026-05-06T16:26:58Z) Inspected existing planning inputs under `plans/22-ui-refactor/pre-exec-plan-mockups/`.
- [x] (2026-05-06T16:26:58Z) Recorded the user's design direction: minimal sci-fi, top-down, controls-first, references from geoDefense Swarm and Colony Defense, and a comparison between canvas-only and hybrid DOM plus Pixi approaches.
- [x] (2026-05-06T16:26:58Z) Created this ExecPlan on disk. No product UI code has been changed.
- [x] (2026-05-06T16:48:00Z) Captured current-state screenshots and video across setup, selected tile, selected tower, targeting, active wave, desktop, narrow, and mobile states.
- [x] (2026-05-06T16:48:00Z) Ran the screenshot UX review and saved findings to `plans/22-ui-refactor/ux-audit.md`.
- [x] (2026-05-06T16:49:30Z) Created the round-one direction package at `plans/22-ui-refactor/mockups/round-1/direction-comparison.md` and decision template at `plans/22-ui-refactor/mockups/decision.md`.
- [x] (2026-05-06T16:50:30Z) Reached the direction gate. Implementation code changes are intentionally blocked until the user records a selected direction in `plans/22-ui-refactor/mockups/decision.md`.
- [x] (2026-05-06T19:37:41Z) Caleb selected the recommended `Hybrid DOM command shell plus Pixi board` direction in `plans/22-ui-refactor/mockups/decision.md`.
- [x] (2026-05-06T19:37:41Z) Updated this ExecPlan with the selected implementation path, concrete files, internal interfaces, tests, root-doc updates, visual validation, and line-count review steps. No UI source code has been changed yet.
- [x] (2026-05-06T19:44:27Z) Caleb requested a round-two hybrid mockup pass before adding the DOM shell structure. Updated this plan so source implementation remains blocked until the round-two hybrid layout direction is selected.
- [x] (2026-05-06T19:44:27Z) Prepared round-two hybrid mockup prompt and decision artifacts under `plans/22-ui-refactor/mockups/round-2-hybrid/`.
- [x] (2026-05-06T19:44:27Z) Attempted the round-two desktop Stitch command and confirmed it is blocked by missing `STITCH_API_KEY`, or `STITCH_ACCESS_TOKEN` plus `GOOGLE_CLOUD_PROJECT`.
- [x] (2026-05-06T20:02:00Z) Loaded Stitch credentials from the repo-root `.env` file after Caleb clarified their location, updated contributor docs so future mockup runs source `.env`, and generated four desktop plus four mobile round-two options.
- [x] (2026-05-06T20:02:00Z) Added a round-two option review at `plans/22-ui-refactor/mockups/round-2-hybrid/option-review.md`.
- [x] (2026-05-06T20:18:00Z) Updated the Stitch mockup workflow so future generations write a browser preview `index.html` and print a clickable preview link. Added `plans/22-ui-refactor/mockups/round-2-hybrid/index.html` for the round-two desktop and mobile options.
- [x] (2026-05-06T20:24:00Z) Corrected the preview link formatter for WSL/Windows 11 so future CLI output uses `file://wsl.localhost/<distro>/...` instead of Linux-local `file:///home/...` URLs.
- [x] (2026-05-06T20:33:51Z) Caleb selected the recommended round-two hybrid options: desktop `option-03` with `option-02` right-panel density, and mobile `option-02` with `option-04` build dialogs plus `option-03` selected-tower detail density. Recorded the selection in `plans/22-ui-refactor/mockups/round-2-hybrid/decision.md`.
- [x] (2026-05-06T20:58:27Z) Caleb approved raising the hand-written HTML/CSS line-count threshold to 2000 lines. Updated `AGENTS.md`, `PLANS.md`, `CODESTYLE.md`, and this plan so Plan 22 validation applies 600 lines to TypeScript/JavaScript-style source and 2000 lines to HTML/CSS.
- [x] (2026-05-06T20:58:27Z) Added a static Plan 22 approval checkpoint in `index.html`, `src/frontend/styles.css`, and `src/frontend/main.ts`, using placeholder DOM content only. This checkpoint intentionally does not initialize Pixi, read backend snapshots, call the backend, wire command callbacks, or attach button/input handlers.
- [x] (2026-05-06T20:58:27Z) Captured static-shell review screenshots at desktop, narrow desktop, mobile, and 320px mobile sizes under `plans/22-ui-refactor/screenshots/static-shell-review/`.
- [x] (2026-05-06T20:58:27Z) Ran the static-shell screenshot UX review, fixed the narrow tray wrapping, 320px header clipping, and heavy right-rail scrollbar, and saved findings to `plans/22-ui-refactor/static-shell-ux-review.md`.
- [x] (2026-05-06T21:01:06Z) Ran `npm run validate` for the static approval checkpoint: typecheck, 84 Vitest unit tests, 10 tooling tests, package build, and frontend build all passed.
- [x] (2026-05-06T21:01:06Z) Ran the current checkpoint line-count review: `index.html` 282 lines, `src/frontend/main.ts` 14 lines, and `src/frontend/styles.css` 1140 lines. These are below the current thresholds of 600 lines for TypeScript/JavaScript-style source and 2000 lines for HTML/CSS.
- [x] (2026-05-06T21:35:00Z) Caleb approved the static shell design checkpoint and authorized continuing Plan 22 implementation.
- [x] (2026-05-06T21:35:00Z) Replaced the static shell with the live hybrid runtime: Pixi now mounts in the battlefield region, `FrontendGameApp` coordinates the board and DOM shell, and command-shell callbacks route to existing setup and backend command methods.
- [x] (2026-05-06T21:35:00Z) Added `src/frontend/commandShellState.ts`, `src/frontend/commandShell.ts`, `src/frontend/commandShellElements.ts`, and `src/frontend/commandShellFormatters.ts` for snapshot-derived DOM command-shell state, rendering, element helpers, and copy formatting.
- [x] (2026-05-06T21:35:00Z) Retired the Pixi HUD surface by deleting `src/frontend/hudRenderer.ts`, `src/frontend/hudControls.ts`, `src/frontend/hudWidgets.ts`, `src/frontend/hudMetrics.ts`, and `src/frontend/targetModeSelect.ts`, then removed `@pixi/ui` from the runtime dependencies.
- [x] (2026-05-06T21:35:00Z) Updated `src/frontend/boardRenderer.ts` so the board fits the DOM-owned battlefield canvas instead of old Pixi HUD metrics.
- [x] (2026-05-06T21:35:00Z) Fixed pre-run build persistence by locking the selected setup source when the first build command mutates the preview run, so pressing Start no longer clears a placed tower.
- [x] (2026-05-06T21:35:00Z) Updated focused frontend tests for board fitting and command-shell view-model behavior; `npm run typecheck` and `npm test` passed.
- [x] (2026-05-06T21:35:00Z) Updated root control docs to describe the hybrid browser frontend and removed stale `@pixi/ui` / canvas HUD references from active docs and code.
- [x] (2026-05-06T21:35:00Z) Captured after-hybrid screenshots and workflow video under `plans/22-ui-refactor/screenshots/after-hybrid/` and `plans/22-ui-refactor/videos/after-hybrid/`.
- [x] (2026-05-06T21:35:00Z) Ran the after-hybrid screenshot UX review and saved it to `plans/22-ui-refactor/after-hybrid-ux-review.md`; no blocking or major findings remain.
- [x] (2026-05-06T21:35:00Z) Ran `npm run validate`: typecheck, 84 Vitest unit tests, 10 tooling tests, package build, and frontend build all passed.
- [x] (2026-05-06T21:35:00Z) Ran `git diff --check`; no whitespace errors were reported.
- [x] (2026-05-06T21:35:00Z) Ran the final line-count review. `src/frontend/styles.css` is 1020 lines under the 2000-line CSS threshold. The largest changed non-test TypeScript files are `src/frontend/gameApp.ts` at 486 lines, `src/frontend/setupController.ts` at 478 lines, `src/frontend/boardRenderer.ts` at 446 lines, `src/frontend/commandShell.ts` at 358 lines, and `src/frontend/commandShellElements.ts` at 319 lines, all below the 600-line source threshold. No follow-up split is required.
- [x] (2026-05-06T22:46:42Z) Caleb reported critical post-implementation regressions: after starting a wave the run cannot be paused in a trustworthy way, towers are not buildable in expected situations, and the map selection UI is effectively gone from the primary workflow.
- [x] (2026-05-06T22:46:42Z) Reopened Plan 22 completion status. The previous "implemented" outcome was incorrect because it relied on static screenshots, a narrow happy-path workflow video, pure helper tests, and build validation without proving the core interactive workflows still worked end to end.
- [x] (2026-05-06T22:46:42Z) Analyzed how the regressions passed review and recorded the escape analysis below. No source fixes were implemented in this pass.
- [x] (2026-05-06T23:37:14Z) Resumed Plan 22 after creating Plan 23. Added Playwright and happy-dom tests that would have caught the escaped pause, build, setup discovery, and command-routing regressions.
- [x] (2026-05-06T23:37:14Z) Fixed the reopened Plan 22 workflow regressions: setup is primary before start, mobile has a Setup tab plus compact run controls, pause visibly renders as `Paused`, rejected build notices are prominent, and active waves no longer replace DOM buttons every simulation tick.
- [x] (2026-05-06T23:37:14Z) Captured after-regression-fix screenshots and workflow video under `plans/22-ui-refactor/screenshots/after-regression-fixes/` and `plans/22-ui-refactor/videos/after-regression-fixes/`.
- [x] (2026-05-06T23:37:14Z) Ran the after-regression screenshot UX review and saved it to `plans/22-ui-refactor/after-regression-fixes-ux-review.md`; no blocking or major issues remain.
- [x] (2026-05-06T23:37:14Z) Ran `npm run validate`: typecheck, 89 Vitest tests, 10 tooling tests, 5 Playwright E2E tests, package build, and frontend build all passed.
- [x] (2026-05-06T23:37:14Z) Ran the final line-count review. `src/frontend/styles.css` is 1064 lines under the 2000-line CSS threshold. The largest changed non-test TypeScript files are `src/frontend/gameApp.ts` at 546 lines, `src/frontend/setupController.ts` at 478 lines, `src/frontend/boardRenderer.ts` at 446 lines, `src/frontend/commandShell.ts` at 410 lines, and `src/frontend/commandShellElements.ts` at 331 lines. No file exceeds its threshold, but future `gameApp.ts` coordinator work should split responsibilities before adding much more code there.
- [x] (2026-05-07T01:57:35Z) Addressed PR #57 review feedback for the Plan 22/23 command-shell throttle by resetting `lastAutoShellRenderTick` when `FrontendGameApp` replaces the `RunController`. The follow-up validation passed with `npm run validate`, `npm run coverage:check`, and `git diff --check`. `src/frontend/gameApp.ts` is now 550 lines, still under the 600-line source threshold.

## Surprises & Discoveries

- Observation: The existing frontend is intentionally Pixi-only.
  Evidence: `index.html` says the only visible application surface is the Pixi canvas mounted into `#stage-host`, and `src/frontend/main.ts` initializes Pixi against that element.

- Observation: A hybrid DOM plus Pixi direction is feasible but architectural.
  Evidence: DOM currently owns only the canvas host and pointer coordinate helpers. Moving dense controls into DOM would change input ownership, styling ownership, accessibility potential, and root documentation.

- Observation: Current mobile board visibility is weak in the existing UI.
  Evidence: Planning screenshots at 390 by 844 showed the board rendered as a small cluster between a large top panel and stacked control panels. This keeps controls readable but makes the tactical field hard to inspect.

- Observation: Future plans #20 and #21 are relevant design inputs.
  Evidence: `plans/20-buildable-walls.md` adds wall build, double-click, and conversion controls. `plans/21-homing-missiles.md` adds visible missile motion and stat readouts. The UI refactor must leave room for both.

- Observation: The user-created pre-ExecPlan mockups split naturally into battle-screen and secondary-screen ideas.
  Evidence: `tactical_command_dark_mode` is a desktop battle command layout, while `enemy_intel`, `glitch_wave_upgrade`, and `pulse_emitter_upgrade` are mobile-like secondary screens for intel and upgrades.

- Observation: `agent-browser` low-level mouse commands did not consistently deliver Pixi canvas clicks during current-state capture.
  Evidence: Early desktop captures stayed in setup state after coordinate mouse clicks. The final interactive captures and video used browser-dispatched pointer events against the canvas.

- Observation: The current-state screenshot review found structural UX limits rather than isolated visual bugs.
  Evidence: `plans/22-ui-refactor/ux-audit.md` records high-severity findings for mobile board readability, selected-control scalability, and the gap between the current developer HUD style and the requested minimal sci-fi direction.

- Observation: Live Stitch generation was not available during round-one packaging.
  Evidence: `env | rg '^STITCH_|^GOOGLE_CLOUD_PROJECT='` returned no credential variables. The round-one package used the user's exported mockups instead.

- Observation: The existing frontend coordinator and HUD modules are already large enough that the hybrid implementation should extract new files instead of expanding them heavily.
  Evidence: `wc -l` reported `src/frontend/gameApp.ts` at 465 lines, `src/frontend/hudControls.ts` at 460 lines, and `src/frontend/setupController.ts` at 478 lines before implementation.

- Observation: The board currently sizes itself through Pixi HUD metrics.
  Evidence: `src/frontend/boardRenderer.ts` imports `buildHudMetrics` from `src/frontend/hudMetrics.ts`, and `buildBoardLayout()` uses `metrics.boardViewport`. The hybrid implementation needs a board viewport owned by the browser shell layout rather than canvas HUD panel reservations.

- Observation: The inherited shell environment did not expose Stitch credentials during initial round-two preparation.
  Evidence: `env | rg '^STITCH_|^GOOGLE_CLOUD_PROJECT='` returned no credential variables on 2026-05-06, so the first Stitch attempt failed before artifact generation.

- Observation: Stitch credentials are stored in the repo-root `.env` file rather than the inherited shell environment.
  Evidence: `awk -F= '/^(STITCH_|GOOGLE_CLOUD_PROJECT=)/ { print $1 }' .env` found `STITCH_API_KEY`, `STITCH_ACCESS_TOKEN`, and `GOOGLE_CLOUD_PROJECT` without printing secret values. Loading `.env` with `set -a; . ./.env; set +a` allowed round-two Stitch generation to complete.

- Observation: The first static shell review found fixable composition issues before user review.
  Evidence: The initial narrow screenshot wrapped the bottom `Next Fast x6` resource chip awkwardly, the first 320px mobile screenshot clipped the header title into the Pause button, and the right-rail scrollbar looked heavier than the selected mockup language. These were fixed before presenting the design.

- Observation: `agent-browser` is available through the repo dependency rather than as a global binary in this shell.
  Evidence: `agent-browser skills get core` failed with `command not found`, while `npx agent-browser skills get core` succeeded and was used for screenshot capture.

- Observation: `src/frontend/commandShell.ts` initially exceeded the 600-line TypeScript source preference after the first dynamic implementation pass.
  Evidence: `wc -l` reported 611 lines. The renderer was split into `commandShell.ts` and `commandShellElements.ts`, bringing the renderer down to 358 lines.

- Observation: A clean browser session is needed when verifying page errors after HMR-heavy frontend refactors.
  Evidence: The original browser session retained a pre-fix `ReferenceError: element is not defined` from an intermediate HMR reload. A new `plan22-hybrid-clean` session reported `{"errors":[]}` after loading the same final app.

- Observation: The original pre-run build flow could clear a tower on Start.
  Evidence: Start recreated the setup-selected preview run when setup was still unlocked. Locking the selected setup source when a build succeeds preserves the placed tower into the active wave; the updated `desktop-active-wave.png` shows the tower firing during the run.

- Observation: The after-hybrid review exercised the design surface more than the product workflows.
  Evidence: `plans/22-ui-refactor/after-hybrid-ux-review.md` focused on screenshots, layout quality, and a desktop build-targeting happy path. It did not record a separate pause/resume proof after wave start, authored/generated/editor map switching proof, mobile setup discovery proof, invalid-placement rejection proof, or a successful build proof after a wave has already started.

- Observation: The pause control exists but is not represented as a first-class run state.
  Evidence: The DOM shell routes pause clicks through `togglePause()`, and `FrontendGameApp` skips ticks while locally paused. The backend snapshot status remains running, so the visible run status can still say `Running`; the review never proved that enemies stop and resume from a user-visible active wave state.

- Observation: Build affordance validation is weaker than backend placement validation.
  Evidence: `commandShellState.ts` enables the selected-tile build action from terrain/buildable/blocked/affordability checks. Backend command handling can still reject a placement that blocks the enemy route or otherwise violates simulation rules, and the hybrid shell does not surface those rejection notices prominently enough for the player to understand why the click did nothing.

- Observation: Map selection controls still exist in the DOM, but the refactor demoted them out of the primary setup workflow.
  Evidence: The setup section contains generated/authored/editor and map adjustment controls, but the desktop right rail prioritizes selected-tile and targeting panels above setup, while the mobile build panel puts setup below build cards and details. After start or setup lock, those controls are disabled. A screenshot can contain the controls in DOM text while the actual workflow feels gone.

- Observation: Frontend workflow tests caught a DOM click-stability bug that screenshot review could not see.
  Evidence: The first Playwright active-wave pause test repeatedly found the Pause button, then saw it detach before the click completed because the command shell rerendered every simulation tick. The final implementation keeps Pixi rendering every tick while throttling automatic command-shell replacement during running waves.

- Observation: The after-regression UX review found one additional mobile workflow gap.
  Evidence: Mobile setup was discoverable through the new Setup tab, but run controls were not consistently close to the active mobile tab. The final implementation adds compact mobile Start/Pause/Reset controls across mobile panels.

## Decision Log

- Decision: Treat issue #48 as a full UI redesign planning and implementation effort, not a small HUD polish pass.
  Rationale: The issue explicitly asks for comprehensive UX review, future feature consideration, Stitch mockups, extensive feedback, and a professional/polished refactor path.
  Date/Author: 2026-05-06 / Caleb and Codex.

- Decision: Optimize the redesign controls-first.
  Rationale: The user selected controls-first during planning. The UI should prioritize dense tower, sidegrade, targeting, wall, upgrade, and intel controls, while still preserving enough board readability for a tower-defense game.
  Date/Author: 2026-05-06 / Caleb and Codex.

- Decision: Compare Pixi canvas-only and hybrid DOM plus Pixi approaches before implementation.
  Rationale: Canvas-only preserves the current architecture, while hybrid DOM likely improves dense controls and accessibility. The tradeoff is high enough that it should be decided with mockups and a small technical assessment before code changes.
  Date/Author: 2026-05-06 / Caleb and Codex.

- Decision: Use geoDefense Swarm and Colony Defense as style references, but keep EDHB's own workflow and hex-board needs authoritative.
  Rationale: The user named these games for minimal top-down sci-fi feel. They should guide visual language, not force EDHB into a copied layout or feature set.
  Date/Author: 2026-05-06 / Caleb and Codex.

- Decision: Use existing exported Stitch mockups as pre-ExecPlan design inputs.
  Rationale: The user already generated and exported mockups under `plans/22-ui-refactor/pre-exec-plan-mockups/`. They are useful local artifacts and should not be duplicated or overwritten.
  Date/Author: 2026-05-06 / Caleb and Codex.

- Decision: Do not edit UI implementation code until the user selects a round-one direction.
  Rationale: The approved plan requires comparing canvas-only and hybrid directions first. Implementing either direction without a recorded selection would make the design decision implicit and harder to reverse.
  Date/Author: 2026-05-06 / Codex.

- Decision: Implement the hybrid DOM command shell plus Pixi board direction.
  Rationale: Caleb accepted the recommended direction after reviewing the current audit and round-one comparison. This direction best matches the controls-first requirement while preserving Pixi for the top-down battlefield.
  Date/Author: 2026-05-06 / Caleb.

- Decision: Add a round-two hybrid visual mockup gate before DOM shell implementation.
  Rationale: The architecture decision chooses DOM plus Pixi ownership, but the actual shell layout, responsive behavior, and visual treatment should be selected from concrete mockups before source code hardens those choices.
  Date/Author: 2026-05-06 / Caleb.

- Decision: Load repo-root `.env` for Stitch mockup generation before declaring credentials missing.
  Rationale: Caleb clarified that the API key is stored in `.env`. Updating the agent-facing docs prevents future false negatives when the inherited shell does not already contain Stitch variables.
  Date/Author: 2026-05-06 / Caleb and Codex.

- Decision: Use the recommended round-two hybrid mockup combination for implementation.
  Rationale: Caleb selected desktop `option-03` as the board-first layout base, with `option-02` right-panel density and restrained styling. Caleb selected mobile `option-02` as the persistent bottom-nav/tab base, with `option-04` focused build dialogs and `option-03` selected-tower detail density. This preserves board readability while giving dense controls room to scale.
  Date/Author: 2026-05-06 / Caleb.

- Decision: Show a static DOM shell for approval before backend or command wiring.
  Rationale: Caleb requested a rendered design checkpoint before adding backend calls, button handlers, inputs, Pixi board wiring, or dynamic objects. Placeholder data is sufficient for visual review and keeps the approval surface easy to revise.
  Date/Author: 2026-05-06 / Caleb and Codex.

- Decision: Use a 2000-line threshold for hand-written HTML and CSS files.
  Rationale: Caleb clarified that HTML and CSS may exceed the 600-line TypeScript-oriented preference. A larger threshold lets a cohesive responsive UI surface stay together while preserving a line-count review guardrail.
  Date/Author: 2026-05-06 / Caleb.

- Decision: Fully retire the Pixi HUD modules instead of keeping a parallel dead command surface.
  Rationale: DOM parity now exists for the current controls. Removing the old modules and `@pixi/ui` avoids maintaining two incompatible UI surfaces and makes the new frontend boundary clear.
  Date/Author: 2026-05-06 / Codex.

- Decision: Reopen Plan 22 and treat the prior after-hybrid completion claim as invalid.
  Rationale: The hybrid shell is present, but known regressions affect core play: pause/resume during waves, tower building feedback and validity, and setup/map selection. A plan that changes the primary game UI cannot be complete while those workflows are broken or hidden.
  Date/Author: 2026-05-06 / Caleb and Codex.

- Decision: Pause runtime fixes until Plan 23 defines frontend workflow regression tests.
  Rationale: The same kinds of bugs can recur unless the repo has tests that drive the actual browser-facing workflows, not just pure view-model helpers and screenshots. Caleb wants Plan 22 fixes and Plan 23 frontend tests shipped together in one PR.
  Date/Author: 2026-05-06 / Caleb.

- Decision: Treat Plan 23's Playwright E2E suite as part of Plan 22's completion gate.
  Rationale: The Plan 22 regressions were browser workflow failures. Plan 22 should not be called complete again unless those workflows pass through real DOM and canvas interactions.
  Date/Author: 2026-05-06 / Caleb and Codex.

- Decision: Keep the DOM command shell stable during active waves by throttling automatic shell replacement.
  Rationale: Pixi must continue rendering smoothly every tick, but replacing the DOM command shell every tick can detach buttons between user intent and click delivery. User actions still force immediate command-shell renders, while passive running-wave updates refresh about once per second.
  Date/Author: 2026-05-06 / Codex.

## Outcomes & Retrospective

Plan 22 is implemented after the regression-fix pass. EDHB now has the intended hybrid browser UI structure: the battlefield remains top-down in Pixi and dense controls live in a responsive DOM command shell. The reopened workflow issues are fixed and guarded by Plan 23's frontend tests: pause/resume is visible and test-proven during active waves, valid tower building works before and after start, rejected placement attempts show prominent command-shell notices, and setup/map selection is a primary workflow on desktop and mobile while setup is unlocked.

The previous completion claim was based on insufficient evidence. `npm run validate`, `git diff --check`, clean browser page-error verification, screenshot review, and line-count review all passed, but those gates did not require end-to-end browser workflow assertions for start, pause, resume, map switching, valid build, invalid build rejection, or mobile setup discovery. Those omissions explain how Plan 22 was marked complete even though core user-facing interactions were broken.

The corrected completion gate now includes Plan 23's Playwright workflow suite and happy-dom command-shell route tests. The final validation run passed with typecheck, 89 Vitest tests, 10 tooling tests, 5 Playwright E2E tests, package build, and frontend build. A later PR #57 review fix added a stale-shell throttle regression and passed `npm run validate`, `npm run coverage:check`, and `git diff --check`. The after-regression screenshot review found no blocking or major visible issues. The only maintainability note is that `src/frontend/gameApp.ts` is 550 lines, still under the 600-line source threshold but close enough that future frontend coordinator work should split it before adding much more code.

## Regression Findings And Review Escape Analysis

### Regressions Found

- Pause/resume: after starting a wave, the UI does not clearly prove or present a paused run state. The pause action is frontend-local, while the snapshot status can continue to read as running, so the user can reasonably perceive that the wave cannot be paused.
- Tower building: the selected-tile build button can appear available when backend placement rules will reject the command. The player receives little or no prominent feedback in the command shell, which makes the build interaction look broken.
- Map selection: generated/authored/editor map controls were technically carried forward, but their placement in the desktop right rail and mobile build panel makes them easy to miss. Once the run starts or setup locks, they are disabled, so the old primary setup workflow feels removed.

### Why Review Missed Them

- The automated tests were pure helper and build checks. They verified command-shell view-model fragments and board sizing, but did not instantiate the browser app, click through DOM controls, run the ticker, or assert backend command outcomes from user-visible actions.
- The browser review was too screenshot-centered. It confirmed layout composition, responsive fit, and visible styling, but did not require scripted workflow proofs for pause/resume, map switching, valid builds, invalid-build feedback, or mobile setup access.
- The workflow video followed a narrow happy path. It showed select/build/inspect/targeting behavior, but did not cover post-start tower placement, route-blocking build rejection, pause after enemies spawn, or authored/generated/editor map selection.
- The review treated "control exists somewhere" as enough. Setup controls remained in the DOM, but the review did not evaluate whether a player could discover and use them as the primary pre-run workflow on desktop and mobile.
- The validation checklist allowed completion without frontend integration tests. `npm run validate` passed because it had no test that would fail when DOM buttons route incorrectly, when backend rejection notices are hidden, or when critical controls are buried behind scrolling and disabled states.

### Implications For Completion

Plan 22 could not be called complete until the hybrid UI was fixed and revalidated with explicit workflow evidence. The required Plan 23 frontend workflow tests now exist, run in `npm run validate`, and pass with the Plan 22 regression fixes.

## Context and Orientation

EDHB is a TypeScript prototype for a 2D hex tower-defense game. The backend simulation is authoritative: callers enqueue commands through `RunController.enqueueCommand`, advance time with `RunController.tick`, and inspect read-only snapshots with `RunController.getSnapshot`. Frontend code renders snapshots and enqueues public commands; it must not mutate backend `GameState` or copy gameplay constants that snapshots can expose.

The current frontend lives in `src/frontend/`. `src/frontend/main.ts` starts Pixi inside `#stage-host` and passes the DOM shell root into `FrontendGameApp`. `src/frontend/gameApp.ts` owns the browser `RunController`, fixed-step ticker, selected tile state, setup-controller wiring, canvas pointer routing, and renderer calls. `src/frontend/boardRenderer.ts` draws the top-down board, route, towers, ranges, enemies, projectiles, and effects. `src/frontend/commandShellState.ts` converts snapshots and frontend selection/setup state into presentation-ready view models. `src/frontend/commandShell.ts` renders those view models into the DOM shell and routes button actions to typed callbacks. `src/frontend/commandShellElements.ts` owns DOM element helpers and parser guards. `src/frontend/commandShellFormatters.ts` owns player-facing copy and stat formatting.

Root control documents constrain this work. `PRODUCT.md` describes current user-visible behavior and must change if the implemented UI workflow changes. `DESIGN.md` owns the stable visual and interaction quality bar and must change if the selected redesign establishes new reusable design language. `ARCHITECTURE.md` owns durable module boundaries and must change if the selected direction adds DOM-owned UI surfaces or new frontend ownership boundaries. `CODESTYLE.md` requires code comments, validation, and a final line-count review for hand-written non-test code files. Its current thresholds are 600 lines for hand-written non-test TypeScript, JavaScript, and similar source files, and 2000 lines for hand-written HTML and CSS files.

The local UI mockup workflow is documented in `.agents/skills/ui-mockups/SKILL.md`. For this plan, the user already supplied exported mockup artifacts, so live Stitch generation is optional until a later round needs it. If live generation is attempted, it requires `STITCH_API_KEY`, or `STITCH_ACCESS_TOKEN` with `GOOGLE_CLOUD_PROJECT`.

## Reference Direction

The web references inspected during planning establish the design goal:

- geoDefense Swarm: neon geometric tower defense with open levels and a hexagonal placement grid. The useful influence is high-contrast geometry, glowing paths, simple tower silhouettes, and top-down tactical readability.
- Colony Defense: minimalist sci-fi tower defense with clear battlefield readability, smart placement, tower upgrades, and path-based waves. The useful influence is restraint, low clutter, and single-screen tactical clarity.

The local exported Stitch artifacts are:

- `plans/22-ui-refactor/pre-exec-plan-mockups/main_screen_two_versions/tactical_command_dark_mode/screen.png`: a desktop command-center battle layout with side panels, top stats, and a large top-down grid.
- `plans/22-ui-refactor/pre-exec-plan-mockups/main_screen_two_versions/main_game_interface/screen.png`: a mobile bottom-nav battle layout with neon hexes and tower selection.
- `plans/22-ui-refactor/pre-exec-plan-mockups/stitch_minimalist_hex_defense/cyberpunk_game_screen/screen.png`: a minimal mobile battle layout with top stats, central hex route, and bottom build choices.
- `plans/22-ui-refactor/pre-exec-plan-mockups/stitch_minimalist_hex_defense/enemy_intel/screen.png`: a mobile enemy and wave intelligence screen.
- `plans/22-ui-refactor/pre-exec-plan-mockups/stitch_minimalist_hex_defense/glitch_wave_upgrade/screen.png`: a mobile upgrade screen with dense upgrade choices.
- `plans/22-ui-refactor/pre-exec-plan-mockups/stitch_minimalist_hex_defense/pulse_emitter_upgrade/screen.png`: a mobile tower detail and enhancement screen.

Treat these artifacts as direction inputs. Do not copy their text labels wholesale, do not introduce their fictional tower names unless a future gameplay plan approves them, and do not adopt their isometric-like hex shadows if those shadows reduce top-down clarity.

## Plan of Work

First, capture a current-state UX audit. Start the Vite app with `npm run dev`, use `agent-browser` to capture screenshots and videos, and save all artifacts under `plans/22-ui-refactor/screenshots/current/` and `plans/22-ui-refactor/videos/current/`. Required states are setup, selected empty tile, selected placed tower, targeting dropdown open, enemy-priority mode, active wave with projectiles/effects if available, desktop, narrow, and mobile.

Second, run the local `review-ui-screenshots` workflow over the current-state artifacts. The review must explicitly inspect board readability, HUD density, setup controls, selected-tile controls, selected-tower controls, targeting controls, notices, mobile layout, and future feature pressure from walls, sidegrades, additional towers, and homing missile visuals. Record findings in this ExecPlan and in a separate `plans/22-ui-refactor/ux-audit.md` file.

Third, prepare a round-one direction package. The package must compare:

- Canvas-only redesign: keep all visible controls inside Pixi and `@pixi/ui`, refactor HUD metrics and controls to be data-driven, add tabs or subpanels inside the canvas, and preserve the current single-surface architecture.
- Hybrid redesign: keep Pixi focused on the top-down board and combat visualization, move dense command panels, tabs, intel, upgrades, and arsenal controls into DOM, and route user actions back to `FrontendGameApp` through typed callback boundaries.

For each path, document UX fit, architecture impact, file ownership, test strategy, risk, and expected root-doc updates. Use the existing mockups as evidence: `tactical_command_dark_mode` strongly informs the desktop command-shell option, while the mobile intel and upgrade screens inform the need for secondary control views.

Fourth, stop for the user's selected round-one direction. No implementation source files should be changed before `plans/22-ui-refactor/mockups/decision.md` records the selected direction, rejected direction, and any hybrid requirements.

Fifth, after direction selection, update this ExecPlan with the concrete implementation path. That update must name files and modules, explain whether DOM or Pixi owns each control surface, list any new internal interfaces, list root docs to update, list tests to add, and include before/after visual evidence paths. Only then should implementation code begin.

The selected direction is now `Hybrid DOM command shell plus Pixi board`. The round-two hybrid mockup gate is complete, so source implementation may begin from the selected path below.

## Round-Two Hybrid Mockup Gate

Round two must decide what the hybrid UI actually looks like before source implementation begins. It should use the selected architecture, current screenshots, `DESIGN.md`, and the user's exported Stitch artifacts to produce or compare concrete visual options for:

- Desktop battle command shell with the top-down Pixi board as the primary visual object.
- Selected empty tile and build controls.
- Selected tower, upgrade, sell, target mode, and enemy-priority controls.
- Setup/generated/authored/editor controls.
- Mobile command-tab layout that keeps the board readable instead of shrinking it into a preview.

Prepared artifacts:

- `plans/22-ui-refactor/mockups/round-2-hybrid/README.md`
- `plans/22-ui-refactor/mockups/round-2-hybrid/prompt-desktop.md`
- `plans/22-ui-refactor/mockups/round-2-hybrid/prompt-mobile.md`
- `plans/22-ui-refactor/mockups/round-2-hybrid/decision.md`
- `plans/22-ui-refactor/mockups/round-2-hybrid/option-review.md`
- `plans/22-ui-refactor/mockups/round-2-hybrid/index.html`
- `plans/22-ui-refactor/mockups/round-2-hybrid/desktop/`
- `plans/22-ui-refactor/mockups/round-2-hybrid/mobile/`

If Stitch credentials become available, generate desktop variants using the tactical command mockup as the strongest reference and mobile variants using the supplied mobile battle or tower-detail mockups as the strongest references. If Stitch remains unavailable, use these prompts and the existing local mockups to do a manual option review, but record the limitation in `decision.md`.

`plans/22-ui-refactor/mockups/round-2-hybrid/decision.md` now records the selected layout direction, rejected options, and implementation notes. Source implementation may proceed from the selected path below.

## Selected Implementation Path

The hybrid implementation changes the browser UI architecture from one Pixi-owned visible surface to two coordinated surfaces:

- Pixi owns the tactical battlefield: board cells, current route, blocked/buildable tile states, selected tile highlight, tower bodies and ranges, enemies, projectiles, combat effects, and board click selection.
- DOM owns the command shell: run controls, wave/status readouts, setup/generated/authored/editor controls, tower picker, selected tile build controls, selected tower upgrade/sell/targeting controls, priority ordering, notices, and future command tabs for walls, sidegrades, upgrades, arsenal, and enemy intel.
- `FrontendGameApp` remains the coordinator. It reads backend snapshots, holds frontend-only selections, sends board render state to Pixi, sends command-shell render state to DOM, and keeps all gameplay mutation behind `RunController.enqueueCommand()`.

Concrete source ownership:

- `index.html`: replace the single visible Pixi-only mount description with a browser game shell containing the Pixi board host and a DOM command-shell host.
- `src/frontend/styles.css`: replace Pixi-only shell styling with the minimal sci-fi DOM layout, including desktop side panels, narrow desktop adjustments, mobile tabs or stacked command regions, focus/disabled states, and safe overflow behavior.
- `src/frontend/main.ts`: load both DOM hosts, initialize Pixi inside the battlefield host, and pass the command-shell host into `FrontendGameApp`.
- `src/frontend/gameApp.ts`: stop constructing the Pixi HUD controls, construct the DOM command shell, render both Pixi board and DOM command shell from the same snapshot-derived state, and keep board pointer routing limited to the canvas.
- `src/frontend/boardRenderer.ts`: remove dependency on Pixi HUD metrics so the board remains centered in the battlefield area reserved by DOM layout.
- `src/frontend/hudRenderer.ts`, `src/frontend/hudControls.ts`, `src/frontend/hudWidgets.ts`, `src/frontend/hudMetrics.ts`, and `src/frontend/targetModeSelect.ts`: retire these Pixi HUD modules once equivalent DOM command-shell behavior exists. Remove `@pixi/ui` from `package.json` if no remaining source import needs it.
- `src/frontend/types.ts`: add the shared frontend interfaces for the DOM command shell. Keep names explicit, such as `CommandShellCallbacks`, `CommandShellRenderState`, and `CommandShellViewModel`.
- New `src/frontend/commandShellState.ts`: pure snapshot-to-view-model helpers that compute labels, enabled/disabled states, selected tower details, selected tile details, setup state, targeting state, priority rows, and notice text without touching the DOM.
- New `src/frontend/commandShell.ts`: a DOM renderer class that owns element creation, event listeners, render updates, cleanup, and typed callback wiring. It should set text through DOM APIs rather than assembling dynamic HTML strings.
- Optional new small files are allowed if they keep hand-written non-test TypeScript files under the 600-line preference, for example `src/frontend/commandShellElements.ts` or `src/frontend/commandShellFormatters.ts`.

Internal interfaces to add or evolve:

- `CommandShellCallbacks`: the DOM equivalent of the current HUD callbacks. Each callback expresses user intent, such as start, pause, reset, choose setup mode, choose tower type, build, upgrade, sell, choose target mode, choose enemy priority type, move priority row, copy/import/save/delete map JSON, and choose editor tool.
- `CommandShellRenderState`: the complete frontend state passed from `FrontendGameApp` into the DOM command shell. It should include the current `RunSnapshot`, pause state, selected tile, selected tower catalog entry, placed tower, selected tower type, selected priority enemy type, latest notice, and `SetupViewState`.
- `CommandShellViewModel`: presentation-ready data produced by pure helpers so DOM rendering stays mostly mechanical and tests can verify control enablement without a browser.
Test strategy:

- Add focused Vitest coverage for `commandShellState.ts` view-model helpers. Cover setup-open state, selected empty buildable tile, selected blocked tile, selected placed tower, target-mode availability, enemy-priority row ordering, and disabled controls when run status prevents action.
- Update or replace `tests/frontendHelpers.test.ts` coverage that currently targets `buildHudMetrics()` and `targetModeSelect.ts` if those modules are retired.
- Keep simulation behavior tests unchanged unless a missing snapshot field is added for presentation. Any new snapshot field should be tested through `RunController`.
- Run `npm run typecheck`, `npm run test:unit`, `npm run build:frontend`, and finally `npm run validate`.

Root documentation updates:

- Update `PRODUCT.md` after implementation to describe the current hybrid browser UI workflow, including the DOM command shell and mobile/narrow layout behavior.
- Update `DESIGN.md` to record the selected minimal sci-fi command-shell design language: restrained dark surfaces, neon geometric accents, compact control groups, readable disabled states, and top-down board priority.
- Update `ARCHITECTURE.md` to document the new frontend split: backend snapshots and commands remain authoritative, Pixi owns battlefield rendering, DOM owns command surfaces, and `FrontendGameApp` coordinates both.
- Update `README.md` only if the run or validation workflow changes. Update `CODESTYLE.md` only if implementation introduces new durable coding conventions rather than just applying existing ones.

Visual validation:

- Treat the existing `plans/22-ui-refactor/screenshots/current/` and `plans/22-ui-refactor/videos/current/` files as the before evidence for this plan.
- Capture after screenshots under `plans/22-ui-refactor/screenshots/after-hybrid/` for desktop setup, desktop selected empty tile, desktop selected tower, desktop targeting or enemy priority, desktop active wave, narrow setup, narrow selected empty tile, mobile setup, and mobile selected empty tile.
- Capture after workflow video under `plans/22-ui-refactor/videos/after-hybrid/desktop-build-targeting-workflow.webm`.
- Run the local `review-ui-screenshots` workflow against current and after artifacts, record findings in this ExecPlan, and fix blocking visible regressions before calling implementation complete.

## Milestones

### Milestone 1: Current UX Audit

This milestone produces evidence of the current UI before any source changes. It captures the real browser surface across desktop, narrow, and mobile states and records a structured UX review. At the end, the repo should contain screenshots, videos, and an audit note that make the current UX problems concrete.

### Milestone 2: Round-One Direction Package

This milestone compares canvas-only and hybrid DOM plus Pixi approaches. At the end, `plans/22-ui-refactor/mockups/round-1/` should contain a written comparison and any prompt or mockup artifacts used to explain the options. The implementation must not proceed past this milestone until the user chooses a direction.

### Milestone 3: Selected Direction And Detailed Implementation Plan

After the user selects a direction, this milestone updates the ExecPlan so it becomes decision-complete for code implementation. It records the selected information architecture, concrete frontend ownership boundaries, tests, docs, visual validation, and line-count review. Round-two mockups are optional because the user already supplied local Stitch exports and selected the round-one hybrid recommendation.

### Milestone 3A: Round-Two Hybrid Mockup Selection

This milestone selects the concrete hybrid shell layout before source implementation. `plans/22-ui-refactor/mockups/round-2-hybrid/decision.md` records the selected desktop and mobile direction, the rejected alternatives, and the required implementation notes. As of 2026-05-06T20:33:51Z, this milestone is complete.

### Milestone 4: UI Implementation

This milestone changes code according to the selected direction. It must preserve the backend command/snapshot boundary, keep the battlefield top-down, and make current controls plus future wall, sidegrade, additional tower, enemy intel, and upgrade surfaces easier to scale.

### Milestone 5: Validation, Visual Review, And Line-Count Review

This milestone captures after screenshots and videos, runs `review-ui-screenshots`, fixes blocking UX findings, runs `npm run validate`, updates root control documents, and records the hand-written non-test code-file line-count review required by `PLANS.md` and `CODESTYLE.md`.

## Concrete Steps

Run commands from `/home/caleb/EDHB`.

1. Confirm the worktree:

       git status --short --branch

   Do not revert unrelated user-created files, including `plans/20-buildable-walls.md`, `plans/21-homing-missiles.md`, or existing `plans/22-ui-refactor/pre-exec-plan-mockups/` artifacts.

2. Start the dev server:

       npm run dev

   Use the printed Vite URL for browser capture. If the default port is already in use, use the URL Vite prints and record it.

3. Load browser workflow guidance:

       agent-browser skills get core

4. Capture current screenshots under `plans/22-ui-refactor/screenshots/current/`:

       desktop-setup.png
       desktop-selected-empty-tile.png
       desktop-selected-tower.png
       desktop-target-mode-open.png
       desktop-enemy-priority.png
       narrow-setup.png
       narrow-selected-empty-tile.png
       mobile-setup.png
       mobile-selected-empty-tile.png

5. Capture at least one current workflow video under `plans/22-ui-refactor/videos/current/`:

       desktop-current-build-targeting-workflow.webm

6. Run a screenshot UX review using `.agents/skills/review-ui-screenshots/SKILL.md`. Save the written findings to:

       plans/22-ui-refactor/ux-audit.md

7. Create the round-one direction package:

       plans/22-ui-refactor/mockups/round-1/direction-comparison.md
       plans/22-ui-refactor/mockups/decision.md

   `decision.md` must remain a template until the user selects a direction.

8. Stop and ask for the selected direction. Do not edit `src/frontend/`, `index.html`, `PRODUCT.md`, `DESIGN.md`, or `ARCHITECTURE.md` until a direction is selected.

Direction selection is now complete. Continue with the hybrid implementation steps:

9. Confirm the clean branch state before source edits:

       git status --short --branch

10. Prepare round-two hybrid mockup artifacts:

       plans/22-ui-refactor/mockups/round-2-hybrid/README.md
       plans/22-ui-refactor/mockups/round-2-hybrid/prompt-desktop.md
       plans/22-ui-refactor/mockups/round-2-hybrid/prompt-mobile.md
       plans/22-ui-refactor/mockups/round-2-hybrid/decision.md

11. If Stitch credentials are available, generate round-two options from the prepared prompts and local references:

       npm run stitch:mockups -- --plan 22-ui-refactor --prompt-file plans/22-ui-refactor/mockups/round-2-hybrid/prompt-desktop.md --reference plans/22-ui-refactor/pre-exec-plan-mockups/main_screen_two_versions/tactical_command_dark_mode --variants 4 --device DESKTOP --title "EDHB hybrid command shell desktop"
       npm run stitch:mockups -- --plan 22-ui-refactor --prompt-file plans/22-ui-refactor/mockups/round-2-hybrid/prompt-mobile.md --reference plans/22-ui-refactor/pre-exec-plan-mockups/stitch_minimalist_hex_defense/pulse_emitter_upgrade --variants 4 --device MOBILE --title "EDHB hybrid command shell mobile"

    Current repository tooling writes generated files to `plans/22-ui-refactor/mockups/`. Preserve the architecture decision and copy or move generated round-two option artifacts into `plans/22-ui-refactor/mockups/round-2-hybrid/` before review. If credentials are unavailable, record that limitation in the round-two decision and do not fabricate generated options.

12. Review round-two options against the current screenshots and existing local mockups. The review must decide the desktop shell structure, mobile control layout, visual density, selected-state treatment, and which future tabs are represented now as placeholders.

13. Complete `plans/22-ui-refactor/mockups/round-2-hybrid/decision.md` and add the selected layout notes to this ExecPlan's Decision Log. Do not edit UI source before this file is complete.

14. Add the DOM shell structure:

       index.html
       src/frontend/styles.css
       src/frontend/main.ts

    The browser document should expose a battlefield host for Pixi and a command-shell host for DOM controls. The layout must remain usable at desktop, narrow desktop, and mobile widths.

15. Add command-shell state and rendering modules:

       src/frontend/commandShellState.ts
       src/frontend/commandShell.ts
       src/frontend/types.ts

    Keep view-model calculation pure and tested. Keep DOM rendering focused on element ownership, text updates, disabled states, selected states, and callback wiring.

16. Update `src/frontend/gameApp.ts` so it coordinates the Pixi `BoardRenderer` and DOM command shell from one render pass. Preserve the backend command boundary: user actions still route through existing methods that enqueue public `GameCommand` values or call setup-controller methods.

17. Update board viewport ownership:

       src/frontend/boardRenderer.ts
       optional src/frontend/boardViewport.ts

    The board should fit inside the DOM-owned battlefield region instead of the old Pixi HUD `boardViewport`.

18. Retire the Pixi HUD surface once DOM parity exists:

       src/frontend/hudRenderer.ts
       src/frontend/hudControls.ts
       src/frontend/hudWidgets.ts
       src/frontend/hudMetrics.ts
       src/frontend/targetModeSelect.ts
       package.json

    Delete or shrink obsolete modules only after equivalent DOM behavior is present and tests are updated. Remove `@pixi/ui` only if no remaining source import needs it.

19. Add or update focused frontend tests:

       tests/frontendHelpers.test.ts
       optional tests/commandShellState.test.ts

    Cover command-shell view-model behavior for setup, buildable tile, blocked tile, selected tower, targeting, priority ordering, and disabled action states.

20. Update root control documents after source behavior is real:

       PRODUCT.md
       DESIGN.md
       ARCHITECTURE.md

    Update `README.md` or `CODESTYLE.md` only if their documented workflows or conventions actually change.

21. Run focused checks while implementing:

       npm run typecheck
       npm run test:unit
       npm run build:frontend

22. Run full validation:

       npm run validate

23. Start the dev server and capture after artifacts:

       npm run dev

    Save screenshots under `plans/22-ui-refactor/screenshots/after-hybrid/` and the workflow video under `plans/22-ui-refactor/videos/after-hybrid/`.

24. Run `review-ui-screenshots` against the before/current and after-hybrid artifacts. Record the review outcome in this ExecPlan and fix blocking UX regressions.

25. Run the final line-count review for changed hand-written non-test code files:

       wc -l index.html src/frontend/*.ts src/frontend/*.css PRODUCT.md DESIGN.md ARCHITECTURE.md README.md CODESTYLE.md

    Record the result in this ExecPlan. If any changed hand-written non-test TypeScript, JavaScript, or similar source file exceeds 600 lines, any hand-written HTML or CSS file exceeds 2000 lines, or any changed hand-written non-test file is close enough to its threshold that maintainability is at risk, recommend a follow-up split or extraction and wait for user approval before doing that follow-up unless it is required to finish the already-approved implementation.

## Validation and Acceptance

Milestone 1 is accepted when current screenshots and at least one video exist under `plans/22-ui-refactor/`, and `ux-audit.md` documents concrete findings with artifact paths and viewports.

Milestone 2 is accepted when the direction package compares canvas-only and hybrid approaches, references the local mockups, states how each path supports future walls, sidegrades, additional towers, enemy intel, and upgrades, and leaves a clear user decision template.

The full implementation is accepted only after a selected direction is recorded, code changes match that direction, root docs are synchronized, `npm run validate` passes, before/after screenshots and videos exist, `review-ui-screenshots` finds no blocking visible regressions, and the final code-file line-count review is recorded.

As of 2026-05-06T23:37:14Z, acceptance is restored after the regression-fix pass. The implementation demonstrates active-wave pause/resume, valid tower building before and after start, invalid-placement rejection feedback, desktop map selection, mobile map selection/setup discovery, and corresponding Plan 23 frontend workflow tests in `npm run validate`.

Milestone 3 is accepted when `plans/22-ui-refactor/mockups/decision.md` records the selected hybrid direction and this ExecPlan names the concrete files, ownership boundaries, tests, root-doc updates, visual evidence paths, validation, and line-count review. As of 2026-05-06T19:37:41Z, Milestone 3 is complete.

Milestone 3A is accepted when `plans/22-ui-refactor/mockups/round-2-hybrid/decision.md` records the selected desktop and mobile hybrid layout direction. As of 2026-05-06T20:33:51Z, Milestone 3A is complete and source implementation may begin.

## Idempotence and Recovery

Screenshot and video capture can be rerun and overwritten at the same paths when improving evidence. The UX audit and direction comparison should be edited in place as living artifacts. If live Stitch generation is unavailable because credentials are missing, record that and use the existing exported mockups instead of fabricating new artifacts.

If the selected direction later changes from canvas-only to hybrid or from hybrid to canvas-only, update this ExecPlan, `mockups/decision.md`, and the direction comparison before editing source code. Do not leave a partial implementation path in the plan.

## Artifacts and Notes

Current artifact roots:

- `plans/22-ui-refactor/pre-exec-plan-mockups/`
- `plans/22-ui-refactor/screenshots/current/`
- `plans/22-ui-refactor/videos/current/`
- `plans/22-ui-refactor/mockups/round-1/`
- `plans/22-ui-refactor/mockups/round-2-hybrid/`
- `plans/22-ui-refactor/mockups/decision.md`
- `plans/22-ui-refactor/ux-audit.md`
- `plans/22-ui-refactor/static-shell-ux-review.md`
- `plans/22-ui-refactor/after-hybrid-ux-review.md`
- `plans/22-ui-refactor/after-regression-fixes-ux-review.md`

Current-state artifacts captured:

- `plans/22-ui-refactor/screenshots/current/desktop-setup.png`
- `plans/22-ui-refactor/screenshots/current/desktop-selected-empty-tile.png`
- `plans/22-ui-refactor/screenshots/current/desktop-selected-tower.png`
- `plans/22-ui-refactor/screenshots/current/desktop-active-wave-projectiles.png`
- `plans/22-ui-refactor/screenshots/current/desktop-target-mode-open.png`
- `plans/22-ui-refactor/screenshots/current/desktop-enemy-priority.png`
- `plans/22-ui-refactor/screenshots/current/narrow-setup.png`
- `plans/22-ui-refactor/screenshots/current/narrow-selected-empty-tile.png`
- `plans/22-ui-refactor/screenshots/current/mobile-setup.png`
- `plans/22-ui-refactor/screenshots/current/mobile-selected-empty-tile.png`
- `plans/22-ui-refactor/videos/current/desktop-current-build-targeting-workflow.webm`

Round-one direction artifacts:

- `plans/22-ui-refactor/mockups/round-1/direction-comparison.md`
- `plans/22-ui-refactor/mockups/decision.md`

Round-two hybrid mockup artifacts:

- `plans/22-ui-refactor/mockups/round-2-hybrid/README.md`
- `plans/22-ui-refactor/mockups/round-2-hybrid/prompt-desktop.md`
- `plans/22-ui-refactor/mockups/round-2-hybrid/prompt-mobile.md`
- `plans/22-ui-refactor/mockups/round-2-hybrid/decision.md`

Static approval-checkpoint artifacts:

- `plans/22-ui-refactor/screenshots/static-shell-review/desktop.png`
- `plans/22-ui-refactor/screenshots/static-shell-review/narrow.png`
- `plans/22-ui-refactor/screenshots/static-shell-review/mobile.png`
- `plans/22-ui-refactor/screenshots/static-shell-review/mobile-320.png`
- `plans/22-ui-refactor/static-shell-ux-review.md`

After-hybrid implementation artifacts:

- `plans/22-ui-refactor/screenshots/after-hybrid/desktop-setup.png`
- `plans/22-ui-refactor/screenshots/after-hybrid/desktop-selected-empty-tile.png`
- `plans/22-ui-refactor/screenshots/after-hybrid/desktop-selected-tower.png`
- `plans/22-ui-refactor/screenshots/after-hybrid/desktop-enemy-priority.png`
- `plans/22-ui-refactor/screenshots/after-hybrid/desktop-active-wave.png`
- `plans/22-ui-refactor/screenshots/after-hybrid/narrow-setup.png`
- `plans/22-ui-refactor/screenshots/after-hybrid/narrow-selected-empty-tile.png`
- `plans/22-ui-refactor/screenshots/after-hybrid/mobile-setup.png`
- `plans/22-ui-refactor/screenshots/after-hybrid/mobile-selected-empty-tile.png`
- `plans/22-ui-refactor/screenshots/after-hybrid/mobile-selected-tower.png`
- `plans/22-ui-refactor/screenshots/after-hybrid/mobile-320-setup.png`
- `plans/22-ui-refactor/videos/after-hybrid/desktop-build-targeting-workflow.webm`
- `plans/22-ui-refactor/after-hybrid-ux-review.md`

After-regression-fix artifacts:

- `plans/22-ui-refactor/screenshots/after-regression-fixes/desktop-setup-first.png`
- `plans/22-ui-refactor/screenshots/after-regression-fixes/desktop-paused-active-wave.png`
- `plans/22-ui-refactor/screenshots/after-regression-fixes/desktop-rejected-build-notice.png`
- `plans/22-ui-refactor/screenshots/after-regression-fixes/mobile-setup-tab.png`
- `plans/22-ui-refactor/screenshots/after-regression-fixes/mobile-paused-state.png`
- `plans/22-ui-refactor/screenshots/after-regression-fixes/mobile-selected-build.png`
- `plans/22-ui-refactor/videos/after-regression-fixes/desktop-regression-workflow.webm`
- `plans/22-ui-refactor/after-regression-fixes-ux-review.md`

Web references inspected during planning:

- `https://www.pocketgamer.com/geodefense-swarm/review/`
- `https://www.pocketgamer.fr/games/011612/geodefense-swarm/screenshots/`
- `https://play.google.com/store/apps/details?id=com.mcpeppergames.ColonyDefense`
- `https://vgtimes.com/games/colony-defense-tower-defense/screenshots/`
- `https://www.mobygames.com/game/colony-defense/screenshots`

Revision note, 2026-05-06: Initial ExecPlan created from issue #48, local frontend inspection, user-selected reference direction, and exported pre-ExecPlan mockups. The plan intentionally stops at the round-one direction gate before UI code changes.

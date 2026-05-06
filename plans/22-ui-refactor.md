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
- [ ] After a direction is selected, update this plan with round-two mockups, the selected implementation path, concrete code edits, validation evidence, root-doc updates, and the required code-file line-count review.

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

## Outcomes & Retrospective

Pending. The first outcome to record is the current-state UX audit and the mockup decision package. Product code has not been changed yet.

## Context and Orientation

EDHB is a TypeScript prototype for a 2D hex tower-defense game. The backend simulation is authoritative: callers enqueue commands through `RunController.enqueueCommand`, advance time with `RunController.tick`, and inspect read-only snapshots with `RunController.getSnapshot`. Frontend code renders snapshots and enqueues public commands; it must not mutate backend `GameState` or copy gameplay constants that snapshots can expose.

The current frontend lives in `src/frontend/`. `src/frontend/main.ts` starts Pixi and attaches its canvas to `#stage-host`. `src/frontend/gameApp.ts` owns the browser `RunController`, fixed-step ticker, selected tile state, setup-controller wiring, pointer routing, and renderer calls. `src/frontend/boardRenderer.ts` draws the top-down board, route, towers, ranges, enemies, projectiles, and effects. `src/frontend/hudRenderer.ts` draws Pixi HUD panels and text. `src/frontend/hudControls.ts` owns persistent `@pixi/ui` buttons, the targeting selector, priority controls, and progress bar. `src/frontend/hudMetrics.ts` computes responsive panel geometry shared by rendering and hit testing.

Root control documents constrain this work. `PRODUCT.md` describes current user-visible behavior and must change if the implemented UI workflow changes. `DESIGN.md` owns the stable visual and interaction quality bar and must change if the selected redesign establishes new reusable design language. `ARCHITECTURE.md` owns durable module boundaries and must change if the selected direction adds DOM-owned UI surfaces or new frontend ownership boundaries. `CODESTYLE.md` requires code comments, validation, and a final line-count review for hand-written non-test code files.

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

## Milestones

### Milestone 1: Current UX Audit

This milestone produces evidence of the current UI before any source changes. It captures the real browser surface across desktop, narrow, and mobile states and records a structured UX review. At the end, the repo should contain screenshots, videos, and an audit note that make the current UX problems concrete.

### Milestone 2: Round-One Direction Package

This milestone compares canvas-only and hybrid DOM plus Pixi approaches. At the end, `plans/22-ui-refactor/mockups/round-1/` should contain a written comparison and any prompt or mockup artifacts used to explain the options. The implementation must not proceed past this milestone until the user chooses a direction.

### Milestone 3: Selected Direction And Detailed Implementation Plan

After the user selects a direction, this milestone updates the ExecPlan so it becomes decision-complete for code implementation. It records round-two mockups if used, the selected information architecture, concrete frontend ownership boundaries, tests, docs, and validation.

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

After direction selection, revise this section with exact implementation edits, tests, docs, validation, visual evidence, and line-count review commands.

## Validation and Acceptance

Milestone 1 is accepted when current screenshots and at least one video exist under `plans/22-ui-refactor/`, and `ux-audit.md` documents concrete findings with artifact paths and viewports.

Milestone 2 is accepted when the direction package compares canvas-only and hybrid approaches, references the local mockups, states how each path supports future walls, sidegrades, additional towers, enemy intel, and upgrades, and leaves a clear user decision template.

The full implementation is accepted only after a selected direction is recorded, code changes match that direction, root docs are synchronized, `npm run validate` passes, before/after screenshots and videos exist, `review-ui-screenshots` finds no blocking visible regressions, and the final code-file line-count review is recorded.

## Idempotence and Recovery

Screenshot and video capture can be rerun and overwritten at the same paths when improving evidence. The UX audit and direction comparison should be edited in place as living artifacts. If live Stitch generation is unavailable because credentials are missing, record that and use the existing exported mockups instead of fabricating new artifacts.

If the selected direction later changes from canvas-only to hybrid or from hybrid to canvas-only, update this ExecPlan, `mockups/decision.md`, and the direction comparison before editing source code. Do not leave a partial implementation path in the plan.

## Artifacts and Notes

Current artifact roots:

- `plans/22-ui-refactor/pre-exec-plan-mockups/`
- `plans/22-ui-refactor/screenshots/current/`
- `plans/22-ui-refactor/videos/current/`
- `plans/22-ui-refactor/mockups/round-1/`
- `plans/22-ui-refactor/mockups/decision.md`
- `plans/22-ui-refactor/ux-audit.md`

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

Web references inspected during planning:

- `https://www.pocketgamer.com/geodefense-swarm/review/`
- `https://www.pocketgamer.fr/games/011612/geodefense-swarm/screenshots/`
- `https://play.google.com/store/apps/details?id=com.mcpeppergames.ColonyDefense`
- `https://vgtimes.com/games/colony-defense-tower-defense/screenshots/`
- `https://www.mobygames.com/game/colony-defense/screenshots`

Revision note, 2026-05-06: Initial ExecPlan created from issue #48, local frontend inspection, user-selected reference direction, and exported pre-ExecPlan mockups. The plan intentionally stops at the round-one direction gate before UI code changes.

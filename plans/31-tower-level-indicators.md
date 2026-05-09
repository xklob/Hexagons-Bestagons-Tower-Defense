# Add tower level indicators

This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds.

This plan follows `PLANS.md` in the repository root. Save this file at `plans/31-tower-level-indicators.md`; the sequence number appears only in the filename.

## Purpose / Big Picture

Players can currently inspect a selected tower to learn its level, but the battlefield itself needs to show level at a glance. Issue #80 asks for a compact visual indicator on towers, with command pips suggested as one possible direction. The first implementation shipped body pips on the PR branch, but user feedback reopened the visual direction. The next implementation pass will replace pips with a more stylistic, body-bound accent system selected from the plan mockups.

## Progress

- [x] (2026-05-09T02:49Z) Read GitHub issue #80 and confirmed it requests glanceable tower-level indicators.
- [x] (2026-05-09T02:49Z) Confirmed the selected direction with the user: body pips, all levels shown, walls included, and no generated mockups.
- [x] (2026-05-09T02:49Z) Created this ExecPlan before implementation edits.
- [x] (2026-05-09T02:50Z) Ran baseline `npm run coverage` and recorded headline percentages.
- [x] (2026-05-09T02:56Z) Captured before screenshots and videos for desktop, narrow/tablet, and mobile gameplay states.
- [x] (2026-05-09T02:58Z) Extracted tower drawing into `src/frontend/towerRenderer.ts` and added level pips to placed tower bodies.
- [x] (2026-05-09T02:58Z) Added focused renderer coverage for level pips and updated existing tower drawing imports.
- [x] (2026-05-09T02:59Z) Updated `PRODUCT.md` and `DESIGN.md` for the current visible behavior and visual language.
- [x] (2026-05-09T02:59Z) Captured after screenshots and videos for desktop, narrow/tablet, and mobile gameplay states.
- [x] (2026-05-09T03:06Z) Ran final coverage, `npm run coverage:check`, `npm run validate`, `git diff --check`, screenshot review, and code-file line-count review.
- [x] (2026-05-09T03:18Z) Reopened the visual direction after user feedback that pips should be replaced by more stylistic accents.
- [x] (2026-05-09T03:18Z) Created a first round of eight selectable pre-implementation mockups under `plans/31-tower-level-indicators/mockups/`.
- [x] (2026-05-09T03:35Z) Replaced the first round after user screenshot feedback. The new round includes the four requested concepts: rounded corners, second inner outline, brighter neon glow, and fractal vertex hexes, plus four alternate concepts.
- [x] (2026-05-09T03:54Z) Marked Option 4, Fractal Vertex Hexes, and Option 5, Armor Fang Plates, as preferred candidates for now.
- [x] (2026-05-09T03:54Z) Changed regular placed-tower and build-ghost body interiors to dark board-colored fills while preserving wall body styling.
- [x] (2026-05-09T04:05Z) Stopped the preview dev server at user request.
- [x] (2026-05-09T04:05Z) Changed regular tower core details from white circles, diamonds, squares, and cross marks to accent-colored nested hexagons.
- [x] (2026-05-09T04:20Z) Changed boost tower accents from laser-blue to gold across tower bodies, build ghosts, range rings, and tower-card glyphs.
- [x] (2026-05-09T04:21Z) Created a third mockup round of twelve selectable level-accent variants close to the preferred fractal-vertex and armor-plate directions, with per-tower assignment controls.
- [x] (2026-05-09T04:30Z) Ran a fresh `npm run coverage` baseline before replacing runtime pips with selected accents.
- [x] (2026-05-09T04:33Z) Recorded the selected directions: Basic uses Round 2 Option 4, Laser uses Round 2 Option 5, and Missile uses Round 3 Option 12.
- [x] (2026-05-09T04:33Z) Replaced regular-tower pips with tower-specific accent drawing in `src/frontend/towerRenderer.ts`; Boost uses a gold nested-corner fallback until a distinct Boost direction is selected.
- [x] (2026-05-09T04:36Z) Ran focused tests, final coverage, grouped coverage gates, full validation, screenshot capture/review, `git diff --check`, and code-file line-count review for the selected accent implementation.
- [x] (2026-05-09T04:58Z) Moved Laser armor fang plates inward so max-level spikes stay inside the tower tile boundary, and filled the Basic level-1 vertex hexagons.
- [x] (2026-05-09T04:58Z) Created a Basic-only mockup round with five alternate progressions for levels 2 through 5 under `plans/31-tower-level-indicators/mockups/basic-progressions/`.
- [x] (2026-05-09T05:07Z) Captured and reviewed a desktop runtime screenshot for the Laser inward-adjustment and Basic filled-vertex refinement.
- [x] (2026-05-09T05:14Z) User selected Basic Progression Option 1, Inward Echoes, for levels 2 through 5.
- [x] (2026-05-09T05:14Z) Implemented Inward Echoes for Basic tower levels 2 through 5 and updated focused renderer coverage.
- [x] (2026-05-09T05:18Z) Updated `PRODUCT.md` and `DESIGN.md` so the durable product and design docs describe Basic Inward Echoes instead of the prior fractal vertex treatment.
- [x] (2026-05-09T05:18Z) Captured and reviewed desktop, tablet, and mobile runtime screenshots for Basic Inward Echoes.
- [x] (2026-05-09T05:18Z) Ran focused tests, final coverage, grouped coverage gates, full validation, screenshot review, `git diff --check`, and code-file line-count review for Basic Inward Echoes.
- [x] (2026-05-09T05:29Z) Fixed Laser and Missile level accents so levels 2 and 4 produce visible geometry changes instead of sharing the prior levels' three-stage density.
- [x] (2026-05-09T05:29Z) Captured and reviewed desktop runtime screenshots for level-2 Laser and level-2 Missile towers.
- [x] (2026-05-09T05:37Z) Fixed Boost level accents so levels 2 and 4 produce visible geometry changes instead of sharing the prior levels' three-stage density.
- [x] (2026-05-09T05:37Z) Captured and reviewed a desktop runtime screenshot for a level-2 Boost tower.

## Surprises & Discoveries

- Observation: `TowerSnapshot` already exposes `level` and `maxLevel`, so this feature should not require backend state or public API changes.
  Evidence: `src/backend/game/types.ts` defines those fields on `TowerSnapshot`, and `src/backend/game/snapshot.ts` fills them from the placed tower plus backend max-level helpers.
- Observation: `src/frontend/boardRenderer.ts` is close to the 600-line maintainability preference before this work begins.
  Evidence: `wc -l src/frontend/boardRenderer.ts` reported 554 lines during planning.
- Observation: The global `agent-browser` binary is not installed in this environment, but the npm fallback works.
  Evidence: `agent-browser skills get core` failed with `command not found`; `npx -y agent-browser skills get core` returned the active workflow guide.
- Observation: Stitch credentials are available, but the requested design surface is a small Pixi vector glyph system rather than a full app layout.
  Evidence: Loading `.env` showed Stitch auth was configured; the mockup artifact was still built as local SVG/HTML so each option maps directly to implementable `Graphics` line and polygon primitives.
- Observation: The first mockup round's angled marks read as too random and too similar, especially on the first option.
  Evidence: User supplied a screenshot of the first example and requested a more varied redo with rounded corners, a second outline, stronger glow, and fractal hex options.
- Observation: The user wants the next mockup round to align with a minimal neon retro cyber-hacker style, using dark or transparent regular tower interiors so outlines and glow effects carry the visual weight.
  Evidence: User supplied a GeoDefense Swarm reference screenshot and requested the base tower interior become black or board-colored before another mockup pass.

## Decision Log

- Decision: Use body pips as the tower-level indicator.
  Rationale: This matches the issue suggestion, avoids Pixi text rendering for tiny board markers, and keeps the battlefield readable.
  Date/Author: 2026-05-09 / User and Codex.
- Decision: Show all placed-tower levels, including level 1, and include walls with a subdued single pip.
  Rationale: A consistent marker language is easier to scan than hiding fresh towers or special-casing walls into visual silence.
  Date/Author: 2026-05-09 / User and Codex.
- Decision: Skip generated UI mockups for this issue.
  Rationale: The selected treatment is small and simple to describe; before/after screenshots and screenshot review are the right evidence for the implementation.
  Date/Author: 2026-05-09 / User and Codex.
- Decision: Extract tower drawing from `src/frontend/boardRenderer.ts` before adding pips.
  Rationale: The existing board renderer is already close to the 600-line source-file preference, and tower drawing has a clear ownership boundary.
  Date/Author: 2026-05-09 / Codex.
- Decision: Use repo-native SVG/HTML mockups instead of live Stitch image generation for the accent redesign round.
  Rationale: The decision is about small vertex-mark glyph geometry inside a Pixi tower body. A local SVG page can show exact level-1, level-3, and level-5 density rules and will translate directly into runtime drawing code.
  Date/Author: 2026-05-09 / Codex.
- Decision: Replace the first mockup round rather than add a second parallel picker.
  Rationale: The user rejected the visual quality of the first round. A single current `index.html` avoids ambiguity and keeps the selection workflow clear.
  Date/Author: 2026-05-09 / Codex.
- Decision: Treat Options 4 and 5 as preferred candidates, but not a final selected direction.
  Rationale: The user likes the fractal and armor-plate directions but wants the regular tower base changed and verified before another mockup round.
  Date/Author: 2026-05-09 / User.
- Decision: Use the board tile color for regular tower interiors and move semantic tower type color to the outline; keep wall interiors unchanged.
  Rationale: A dark body supports the requested neon retro visual direction and lets future level accents and glow effects become the main visual signal, while walls should continue reading as blockers.
  Date/Author: 2026-05-09 / User and Codex.
- Decision: Use the same nested-hex core detail for regular towers, colored by each tower's semantic outline color.
  Rationale: The user wants the inner circle and ring to become hexagons and match the tower outline; type-specific detail shapes can be revisited later because color is sufficient for now.
  Date/Author: 2026-05-09 / User and Codex.
- Decision: Use gold for boost tower accents instead of sharing laser blue.
  Rationale: Laser and boost were visually colliding after the shared nested-hex core change; gold preserves the minimal glyph system while making boost distinct.
  Date/Author: 2026-05-09 / User and Codex.
- Decision: Expand the preferred Round 2 directions into a Round 3 picker with per-tower assignments.
  Rationale: The user wants different tower types to be able to use different level-accent systems, and the prior favorites provide two strong families rather than enough options for every regular tower type.
  Date/Author: 2026-05-09 / User.
- Decision: Use Basic = Round 2 Option 4 Fractal Vertex Hexes, Laser = Round 2 Option 5 Armor Fang Plates, and Missile = Round 3 Option 12 Nested Corner Shields.
  Rationale: These are the user's selected per-tower directions after reviewing the mockup rounds.
  Date/Author: 2026-05-09 / User.
- Decision: Use a gold nested-corner fallback for Boost until a distinct Boost option is selected.
  Rationale: Boost was not included in the latest selection, but leaving only Boost on the rejected pip language would make regular-tower indicators inconsistent.
  Date/Author: 2026-05-09 / Codex.
- Decision: Keep the Basic tower's level-1 vertex-hex concept, but reopen levels 2 through 5 for another mockup round.
  Rationale: The user likes the level-1 base, wants the small vertex hexagons filled, and does not like the current higher-level fractal progression.
  Date/Author: 2026-05-09 / User.
- Decision: Move Laser armor fang plates inward without changing their shape language.
  Rationale: The max-level Laser spikes extended beyond the tile boundary; the user wants them closer to the tower center while otherwise preserving the design.
  Date/Author: 2026-05-09 / User.
- Decision: Use Basic Progression Option 1, Inward Echoes, for Basic tower levels 2 through 5.
  Rationale: This is the user's selected follow-up from the Basic-only mockup round. It preserves the approved filled level-1 vertex hexes and grows level density inward so the Basic tower stays compact.
  Date/Author: 2026-05-09 / User.

## Outcomes & Retrospective

The first implementation is complete, but it is no longer the selected final visual direction. The Pixi battlefield now draws compact, color-matched tower-level accents on regular placed towers from snapshot level data instead of body pips. Basic towers use filled level-1 vertex hexagons and the selected Inward Echoes progression for levels 2 through 5. Laser towers use inward armor fang plates with one visible layer per level, missile towers use nested corner shields with one visible layer per level, and boost towers use the same compact nested-corner fallback in gold with one visible layer per level until a distinct Boost treatment is selected. Regular non-wall tower interiors use the dark board tile color, with semantic tower color carried by the outline and level accents.

## Context and Orientation

EDHB is a TypeScript hex tower-defense prototype. The backend simulation is authoritative: callers enqueue commands through `RunController`, the simulation mutates `GameState`, and snapshots expose copy-safe values to tests and the frontend. The frontend renders the battlefield with Pixi in `src/frontend/boardRenderer.ts` and renders command controls with DOM modules such as `src/frontend/commandShell.ts`.

Tower levels are backend gameplay state. `src/backend/game/types.ts` exposes `TowerSnapshot.level` and `TowerSnapshot.maxLevel`, and `src/backend/game/snapshot.ts` copies those fields for every placed tower. The frontend must consume those snapshot fields rather than recomputing upgrade state or importing simulation internals.

`DESIGN.md` says the board should remain tactical, readable, and board-first. It allows game feedback on the battlefield but warns against effects that obscure routes, towers, enemies, projectiles, or resources. `PRODUCT.md` describes the current browser frontend as a Pixi battlefield with visible towers and a DOM command shell; this feature changes that current visible behavior and must update `PRODUCT.md`. `CODESTYLE.md` strongly prefers hand-written non-test TypeScript, JavaScript, and similar source files below 600 lines. `src/frontend/boardRenderer.ts` starts this plan at 554 lines, so implementation should extract tower drawing into a focused module instead of making that file larger.

## Plan of Work

First, capture baseline evidence. Run `npm run coverage` before code edits and record the headline line, function, branch, and statement percentages here. Start the Vite dev server with `npm run dev`, use the `agent-browser` workflow to capture before screenshots and videos of a gameplay board with selected tower controls and visible towers across desktop, narrow/tablet, and mobile viewports, and save them under `plans/31-tower-level-indicators/screenshots/` and `plans/31-tower-level-indicators/videos/`.

Second, refactor tower drawing into a focused frontend renderer. Move `drawTowerBody`, `drawTowerGhost`, `chooseTowerBodyColor`, and tower drawing constants from `src/frontend/boardRenderer.ts` into a new `src/frontend/towerRenderer.ts` file with the required file header and comments. Keep build ghost behavior unchanged because unbuilt catalog entries do not have runtime tower levels.

Third, add selected accents to placed tower bodies. Change placed tower rendering so `drawTowerBody` receives enough snapshot data to read `attackKind`, `level`, and `maxLevel`. Draw the existing tower body shape first, then draw the selected body-bound accent family for the tower type. Clamp level data to the current five regular tower levels and map levels into three visual density stages: low, mid, and max. Do not add new dependencies or backend fields.

Fourth, update tests. Move tower-renderer imports in `tests/frontendRenderer.test.ts` to the new module, and add assertions that the selected accent families increase in visual density at level 1, level 3, and level 5. Existing board renderer tests should continue to prove board, route, tower, projectile, combat, enemy, and particle layers draw.

Fifth, update documentation. In `PRODUCT.md`, record that the Pixi battlefield now draws tower-specific body-bound level accents on placed regular towers. In `DESIGN.md`, add a durable note that tower level indicators should stay compact, body-bound, and aligned with the minimal neon retro cyber direction. Do not update `ROADMAP.md`, `ARCHITECTURE.md`, or `CODESTYLE.md` unless implementation uncovers a durable product-direction, architectural, or style-rule change.

Finally, validate and capture after evidence. Repeat `npm run coverage`, compare against the baseline, run `npm run coverage:check`, run the focused renderer tests, run `npm run validate`, run `git diff --check`, capture matching after screenshots and videos, inspect the before/after evidence with `review-ui-screenshots`, and run the code-file line-count review from `CODESTYLE.md`. If the line-count review finds an over-limit or risky non-test file, recommend a follow-up and do not implement that follow-up without explicit user approval.

The current selected implementation uses `plans/31-tower-level-indicators/mockups/index.html`, the prior Round 2 favorites, and `plans/31-tower-level-indicators/mockups/basic-progressions/index.html` as references. `plans/31-tower-level-indicators/mockups/decision.md` records the current tower selections and the still-pending Boost direction. Basic levels 2 through 5 now use Basic Progression Option 1, Inward Echoes.

## Concrete Steps

Work from `/home/caleb/EDHB`.

Run baseline coverage before implementation edits:

    npm run coverage

Create artifact directories:

    mkdir -p plans/31-tower-level-indicators/screenshots plans/31-tower-level-indicators/videos

Start the browser frontend for screenshot evidence:

    npm run dev -- --host 127.0.0.1

Use `agent-browser skills get core`, then capture before screenshots and videos for these states:

- Desktop 1440x900 gameplay with a selected upgraded basic tower, selected-tower controls visible, and a wall visible.
- Narrow/tablet 820x900 gameplay with the same visual state.
- Mobile 390x844 gameplay with the mobile command panel visible and the same tower/wall state.

Use paths like:

    plans/31-tower-level-indicators/screenshots/before-desktop.png
    plans/31-tower-level-indicators/screenshots/before-tablet.png
    plans/31-tower-level-indicators/screenshots/before-mobile.png
    plans/31-tower-level-indicators/videos/before-desktop.webm

After implementation, run:

    npm run test:unit -- tests/frontendRenderer.test.ts
    npm run coverage
    npm run coverage:check
    npm run validate
    git diff --check

Capture matching after screenshots and videos:

    plans/31-tower-level-indicators/screenshots/after-desktop.png
    plans/31-tower-level-indicators/screenshots/after-tablet.png
    plans/31-tower-level-indicators/screenshots/after-mobile.png
    plans/31-tower-level-indicators/videos/after-desktop.webm

Run the code-file line-count review:

    { rg --files src dev scripts -g '*.ts' -g '*.tsx' -g '*.js' -g '*.jsx' -g '*.mjs' -g '*.css' -g '*.html'; printf '%s\n' index.html vite.config.ts vitest.config.ts; } | sort -u | xargs wc -l | sort -nr

## Validation and Acceptance

The user-visible acceptance criterion is that after starting a run and upgrading towers, regular placed tower bodies visibly show selected tower-specific level accents on the Pixi battlefield. Basic, laser, and missile towers should read as distinct accent systems while preserving their semantic colors; boost should remain gold and compact until a distinct Boost direction is chosen. The indicators must remain readable in desktop, narrow/tablet, and mobile screenshots without obscuring path, enemies, health/shield bars, projectiles, range rings, or command controls.

`npm run test:unit -- tests/frontendRenderer.test.ts` must pass and include assertions for the selected accent drawing behavior. `npm run coverage` must be recorded before and after implementation; any unexplained headline drop of 2 percentage points or more, or meaningful drop in changed renderer behavior, must be fixed with tests before completion. `npm run coverage:check`, `npm run validate`, and `git diff --check` must pass. `PRODUCT.md` and `DESIGN.md` must match the final visible behavior.

Screenshot review must inspect the board, towers, path, enemies, range rings, selected-tower panel, build/upgrade/sell controls, targeting controls when visible, notices if any, and responsive rearrangements. Any blocking or obvious UX issue from that pass must be fixed or explicitly deferred by the user before completion.

## Idempotence and Recovery

The renderer changes are additive and safe to rerun through tests. Screenshot capture can be repeated by overwriting plan-scoped artifacts. If the dev server is already running, reuse its URL or start a new one on a free port. If baseline screenshots cannot be captured from the unchanged state, record that limitation here before implementation; this plan was created before source edits, so a normal baseline should be possible.

If validation creates generated directories such as `coverage/`, `dist/`, or `test-results/`, leave tracked source files intact and avoid staging generated output unless it is intentionally tracked plan evidence. Do not use destructive git commands to recover; inspect `git status` and repair only files changed by this plan.

## Artifacts and Notes

Baseline and final artifact paths will be recorded here as they are created.

Coverage baseline from `npm run coverage` on 2026-05-09T02:50Z: 172 tests passed across 15 files. Lines 95.20%, functions 98.47%, branches 90.75%, statements 95.29%.

Final coverage from `npm run coverage` on 2026-05-09T03:00Z: 173 tests passed across 15 files. Lines 95.25%, functions 98.47%, branches 90.80%, statements 95.33%. Compared with the baseline, lines increased by 0.05 percentage points, functions were unchanged, branches increased by 0.05 percentage points, and statements increased by 0.04 percentage points.

Screenshot UX review: `plans/31-tower-level-indicators/screenshot-ux-review.md`; no findings.

Line-count review: no hand-written non-test TypeScript, JavaScript, HTML, or CSS file is over the repository threshold. Largest non-test source files after the split include `src/backend/game/types.ts` at 578 lines, `src/frontend/gameApp.ts` at 576 lines, `src/frontend/setupController.ts` at 483 lines, and `src/frontend/boardRenderer.ts` at 420 lines. New `src/frontend/towerRenderer.ts` is 197 lines. `tests/frontendRenderer.test.ts` is 584 lines; tests are exempt from the 600-line refactor trigger under `CODESTYLE.md`.

Before screenshots:

- `plans/31-tower-level-indicators/screenshots/before-desktop.png` at 1440x900, paused gameplay with a selected level-4 basic tower and one wall visible.
- `plans/31-tower-level-indicators/screenshots/before-tablet.png` at 820x900, same state.
- `plans/31-tower-level-indicators/screenshots/before-mobile.png` at 390x844, same state with mobile command panel visible.

Before videos:

- `plans/31-tower-level-indicators/videos/before-desktop.webm`
- `plans/31-tower-level-indicators/videos/before-tablet.webm`
- `plans/31-tower-level-indicators/videos/before-mobile.webm`

After screenshots:

- `plans/31-tower-level-indicators/screenshots/after-desktop.png` at 1440x900, paused gameplay with the selected level-4 basic tower showing four pips and one wall showing one subdued pip.
- `plans/31-tower-level-indicators/screenshots/after-tablet.png` at 820x900, same state.
- `plans/31-tower-level-indicators/screenshots/after-mobile.png` at 390x844, same state with mobile command panel visible.

After videos:

- `plans/31-tower-level-indicators/videos/after-desktop.webm`
- `plans/31-tower-level-indicators/videos/after-tablet.webm`
- `plans/31-tower-level-indicators/videos/after-mobile.webm`

Validation commands completed:

- `npm run test:unit -- tests/frontendRenderer.test.ts`: 1 file passed, 6 tests passed.
- `npm run typecheck`: passed.
- `npm run coverage`: passed with 173 tests and final headline metrics recorded above.
- `npm run coverage:check`: passed grouped 90% gates for `src/frontend/**`, `src/backend/**`, and aggregate `src/**`.
- `npm run validate`: passed typecheck, unit tests, tooling tests, 7 Playwright workflows, package build, and frontend build; rerun after final type-only/comment cleanup.
- `git diff --check`: passed.

Dark base verification commands completed on 2026-05-09T03:49Z:

- `npm run test:unit -- tests/frontendRenderer.test.ts`: 1 file passed, 7 tests passed.
- `npm run typecheck`: passed.
- `git diff --check`: passed before browser capture.
- Browser preview at `http://127.0.0.1:5173/?edhbTest=1` loaded through `agent-browser`; a regular basic tower and a wall were built through real UI controls while paused.

Mockup artifacts:

- `plans/31-tower-level-indicators/mockups/index.html` - local browser picker for twelve Round 3 options with per-tower assignment controls.
- `plans/31-tower-level-indicators/mockups/index.md` - text summary of the twelve Round 3 options.
- `plans/31-tower-level-indicators/mockups/stitch-prompt.md` - prompt/spec used to frame the Round 3 mockup round.
- `plans/31-tower-level-indicators/mockups/decision.md` - records the prior Round 2 favorites, selected Basic, Laser, and Missile directions, and pending Boost direction.
- `plans/31-tower-level-indicators/mockups/basic-progressions/index.html` - local browser picker for five Basic tower level-progressions that preserve the approved level-1 base; Option 1 is marked as selected.
- `plans/31-tower-level-indicators/mockups/basic-progressions/index.md` - text summary of the five Basic progression options and the selected Option 1 direction.
- `plans/31-tower-level-indicators/mockups/basic-progressions/prompt.md` - prompt/spec used to frame the Basic progression mockup round.

Dark base verification screenshots:

- `plans/31-tower-level-indicators/screenshots/dark-base-desktop.png` at 1440x900, paused gameplay with a selected basic tower using a dark board-colored interior and one wall visible.
- `plans/31-tower-level-indicators/screenshots/dark-base-tablet.png` at 820x900, same state after resizing.
- `plans/31-tower-level-indicators/screenshots/dark-base-mobile.png` at 390x844, same state with the mobile bottom panel visible.

Hex detail verification commands completed on 2026-05-09T04:00Z:

- `npm run test:unit -- tests/frontendRenderer.test.ts`: 1 file passed, 8 tests passed.
- `npm run typecheck`: passed.
- `git diff --check`: passed before browser capture.
- Browser preview at `http://127.0.0.1:5174/?edhbTest=1` loaded through `agent-browser`; basic, laser, and missile towers were built through real UI controls while paused.

Hex detail verification screenshots:

- `plans/31-tower-level-indicators/screenshots/hex-detail-desktop.png` at 1440x900, paused gameplay with basic, laser, and missile towers using accent-colored nested hex details.
- `plans/31-tower-level-indicators/screenshots/hex-detail-tablet.png` at 820x900, same state after resizing.
- `plans/31-tower-level-indicators/screenshots/hex-detail-mobile.png` at 390x844, same state with the mobile bottom panel visible.

Boost gold verification commands completed on 2026-05-09T04:05Z:

- `npm run test:unit -- tests/frontendRenderer.test.ts`: 1 file passed, 8 tests passed.
- `npm run typecheck`: passed.
- `git diff --check`: passed before browser capture.
- Browser preview at `http://127.0.0.1:5174/?edhbTest=1` loaded through `agent-browser`; laser and boost towers were built through real UI controls while paused, then the preview server was stopped.

Boost gold verification screenshot:

- `plans/31-tower-level-indicators/screenshots/boost-gold-desktop.png` at 1440x900, paused gameplay with the boost tower selected and drawn in gold beside a blue laser tower.

PR update validation completed on 2026-05-09T04:09Z:

- `npm run coverage`: passed with 175 tests across 15 files. Lines 95.21%, functions 98.47%, branches 90.74%, statements 95.29%.
- `npm run coverage:check`: passed grouped 90% gates for `src/frontend/**`, `src/backend/**`, and aggregate `src/**`.
- `npm run validate`: passed typecheck, unit tests, tooling tests, 7 Playwright workflows, package build, and frontend build.
- `git diff --check`: passed.
- Code-file line-count review found no over-limit non-test source files. Largest non-test files included `src/backend/game/types.ts` at 578 lines, `src/frontend/gameApp.ts` at 576 lines, `src/frontend/setupController.ts` at 483 lines, `src/frontend/commandShell.ts` at 436 lines, `src/frontend/boardRenderer.ts` at 420 lines, and `src/frontend/towerRenderer.ts` at 148 lines. `tests/frontendRenderer.test.ts` is 657 lines; tests are exempt under `CODESTYLE.md`.

Selected-accent implementation baseline from `npm run coverage` on 2026-05-09T04:30Z: 175 tests passed across 15 files. Lines 95.21%, functions 98.47%, branches 90.74%, statements 95.29%.

Selected-accent final coverage from `npm run coverage` on 2026-05-09T04:35Z: 175 tests passed across 15 files. Lines 95.31%, functions 98.51%, branches 90.73%, statements 95.39%. Compared with the selected-accent baseline, lines increased by 0.10 percentage points, functions increased by 0.04 percentage points, branches decreased by 0.01 percentage points, and statements increased by 0.10 percentage points.

Selected-accent validation commands completed on 2026-05-09T04:36Z:

- `npm run test:unit -- tests/frontendRenderer.test.ts`: 1 file passed, 8 tests passed.
- `npm run typecheck`: passed.
- `npm run coverage`: passed with final selected-accent headline metrics recorded above.
- `npm run coverage:check`: passed grouped 90% gates for `src/frontend/**`, `src/backend/**`, and aggregate `src/**`.
- `npm run validate`: passed typecheck, unit tests, tooling tests, 7 Playwright workflows, package build, and frontend build.
- `git diff --check`: passed.
- Code-file line-count review found no over-limit non-test source files. Largest non-test files included `src/backend/game/types.ts` at 578 lines, `src/frontend/gameApp.ts` at 576 lines, `src/frontend/setupController.ts` at 483 lines, `src/frontend/commandShell.ts` at 436 lines, `src/frontend/boardRenderer.ts` at 420 lines, and `src/frontend/towerRenderer.ts` at 367 lines. `tests/frontendRenderer.test.ts` is 673 lines; tests are exempt under `CODESTYLE.md`.

Selected-accent screenshots:

- `plans/31-tower-level-indicators/screenshots/selected-accents-desktop.png` at 1440x900, paused gameplay with Basic, Laser, Missile, and Boost level-1 towers visible and Boost selected.
- `plans/31-tower-level-indicators/screenshots/selected-accents-tablet.png` at 820x900, same state after resizing.
- `plans/31-tower-level-indicators/screenshots/selected-accents-mobile.png` at 390x844, same state with the mobile bottom panel visible.

Selected-accent screenshot UX review: appended to `plans/31-tower-level-indicators/screenshot-ux-review.md`; no findings. The first screenshot attempt was recaptured because it included a rejected-build notice from setup; final artifacts show a clean `Ready` notice.

Basic/Laser refinement verification commands completed on 2026-05-09T05:07Z:

- `npm run test:unit -- tests/frontendRenderer.test.ts`: 1 file passed, 8 tests passed.
- `npm run typecheck`: passed.
- `npm run coverage`: passed with 175 tests across 15 files. Lines 95.31%, functions 98.51%, branches 90.73%, statements 95.39%.
- `npm run coverage:check`: passed grouped 90% gates for `src/frontend/**`, `src/backend/**`, and aggregate `src/**`.
- `npm run validate`: passed typecheck, unit tests, tooling tests, 7 Playwright workflows, package build, and frontend build.
- `git diff --check`: passed before browser capture.
- Browser preview at `http://127.0.0.1:5173/?edhbTest=1` loaded through `agent-browser`; Basic and Laser towers were built through real UI controls while paused.
- The browser session was closed and the Vite dev server on port 5173 was stopped after capture.
- Code-file line-count review found no over-limit non-test source files in the changed runtime path. `src/frontend/towerRenderer.ts` is 368 lines, and `plans/31-tower-level-indicators/mockups/basic-progressions/index.html` is 496 lines. `tests/frontendRenderer.test.ts` is 677 lines; tests are exempt under `CODESTYLE.md`.

Basic/Laser refinement screenshot:

- `plans/31-tower-level-indicators/screenshots/basic-laser-refinement-desktop.png` at 1440x900, paused gameplay with the filled Basic level-1 vertex hexes and the adjusted Laser tower visible.

Basic/Laser refinement screenshot UX review: appended to `plans/31-tower-level-indicators/screenshot-ux-review.md`; no findings. The max-level Laser boundary is covered by the focused renderer test because the quick browser scenario renders affordable level-1 towers.

Basic Inward Echoes validation commands completed on 2026-05-09T05:18Z:

- `npm run test:unit -- tests/frontendRenderer.test.ts`: 1 file passed, 8 tests passed.
- `npm run typecheck`: passed.
- `npm run coverage`: passed with 175 tests across 15 files. Lines 95.30%, functions 98.51%, branches 90.71%, statements 95.39%.
- `npm run coverage:check`: passed grouped 90% gates for `src/frontend/**`, `src/backend/**`, and aggregate `src/**`.
- `npm run validate`: passed typecheck, unit tests, tooling tests, 7 Playwright workflows, package build, and frontend build.
- `git diff --check`: passed.
- Browser preview at `http://127.0.0.1:5173/?edhbTest=1` loaded through `agent-browser`; a Basic tower was built and upgraded to level 4 through real gameplay controls while paused.
- The browser session was closed and the Vite dev server on port 5173 was stopped after capture.
- Code-file line-count review found no over-limit non-test source files in the changed runtime path. `src/frontend/towerRenderer.ts` is 364 lines, and `plans/31-tower-level-indicators/mockups/basic-progressions/index.html` is 498 lines. `tests/frontendRenderer.test.ts` is 684 lines; tests are exempt under `CODESTYLE.md`.

Basic Inward Echoes screenshots:

- `plans/31-tower-level-indicators/screenshots/basic-inward-echoes-desktop.png` at 1440x900, paused gameplay with a selected level-4 Basic tower using Inward Echoes.
- `plans/31-tower-level-indicators/screenshots/basic-inward-echoes-tablet.png` at 820x900, same state after resizing.
- `plans/31-tower-level-indicators/screenshots/basic-inward-echoes-mobile.png` at 390x844, same state with the mobile bottom panel visible.

Basic Inward Echoes screenshot UX review: appended to `plans/31-tower-level-indicators/screenshot-ux-review.md`; no findings. The focused renderer test covers exact Basic accent counts through level 5 and confirms max Basic accent extent stays within the tile radius.

Laser/Missile per-level progression verification commands completed on 2026-05-09T05:29Z:

- `npm run test:unit -- tests/frontendRenderer.test.ts`: 1 file passed, 8 tests passed.
- `npm run typecheck`: passed.
- `npm run coverage`: passed with 175 tests across 15 files. Lines 95.30%, functions 98.51%, branches 90.67%, statements 95.39%.
- `npm run coverage:check`: passed grouped 90% gates for `src/frontend/**`, `src/backend/**`, and aggregate `src/**`.
- `npm run validate`: passed typecheck, unit tests, tooling tests, 7 Playwright workflows, package build, and frontend build.
- `git diff --check`: passed.
- Browser preview at `http://127.0.0.1:5173/?edhbTest=1` loaded through `agent-browser`; a Laser tower and a Missile tower were each built and upgraded to level 2 through real gameplay controls while paused.
- The browser session was closed and the Vite dev server on port 5173 was stopped after capture.
- Code-file line-count review found no over-limit non-test source files in the changed runtime path. `src/frontend/towerRenderer.ts` is 369 lines. `tests/frontendRenderer.test.ts` is 689 lines; tests are exempt under `CODESTYLE.md`.

Laser/Missile per-level screenshots:

- `plans/31-tower-level-indicators/screenshots/laser-level-two-depth-desktop.png` at 1440x900, paused gameplay with a selected level-2 Laser tower.
- `plans/31-tower-level-indicators/screenshots/missile-level-two-depth-desktop.png` at 1440x900, paused gameplay with a selected level-2 Missile tower.

Laser/Missile screenshot UX review: appended to `plans/31-tower-level-indicators/screenshot-ux-review.md`; no findings. The focused renderer test covers exact Laser and Missile accent counts for levels 1 through 5, plus Laser's max-level tile-boundary constraint.

Boost per-level progression verification commands completed on 2026-05-09T05:37Z:

- `npm run test:unit -- tests/frontendRenderer.test.ts`: 1 file passed, 8 tests passed.
- `npm run typecheck`: passed.
- `npm run coverage`: passed with 175 tests across 15 files. Lines 95.30%, functions 98.51%, branches 90.68%, statements 95.38%.
- `npm run coverage:check`: passed grouped 90% gates for `src/frontend/**`, `src/backend/**`, and aggregate `src/**`.
- `npm run validate`: passed typecheck, unit tests, tooling tests, 7 Playwright workflows, package build, and frontend build.
- `git diff --check`: passed.
- Browser preview at `http://127.0.0.1:5173/?edhbTest=1` loaded through `agent-browser`; a Boost tower was built and upgraded to level 2 through real gameplay controls while paused.
- The browser session was closed and the Vite dev server on port 5173 was stopped after capture.
- Code-file line-count review found no over-limit non-test source files in the changed runtime path. `src/frontend/towerRenderer.ts` is 349 lines. `tests/frontendRenderer.test.ts` is 689 lines; tests are exempt under `CODESTYLE.md`.

Boost per-level screenshot:

- `plans/31-tower-level-indicators/screenshots/boost-level-two-depth-desktop.png` at 1440x900, paused gameplay with a selected level-2 Boost tower.

Boost screenshot UX review: appended to `plans/31-tower-level-indicators/screenshot-ux-review.md`; no findings. The focused renderer test covers exact Boost accent counts for levels 1 through 5.

## Interfaces and Dependencies

No new runtime dependency is allowed. The implementation uses existing Pixi `Graphics` drawing APIs.

At completion, `src/frontend/towerRenderer.ts` owns tower-specific Pixi drawing helpers:

    export function drawTowerBody(
      graphics: Graphics,
      tower: Pick<RunSnapshot["towers"][number], "attackKind" | "level" | "maxLevel">,
      center: Vec2,
      tileRadius: number
    ): void

    export function drawTowerGhost(
      graphics: Graphics,
      attackKind: RunSnapshot["towerCatalog"][number]["attackKind"],
      center: Vec2,
      tileRadius: number
    ): void

`src/frontend/boardRenderer.ts` remains responsible for board layers and entity ordering. It imports tower drawing helpers and passes each placed tower snapshot to `drawTowerBody`.

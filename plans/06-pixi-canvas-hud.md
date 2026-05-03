# Add Pixi-only canvas HUD

This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds.

This plan follows `PLANS.md` in the repository root. Save this file at `plans/06-pixi-canvas-hud.md`.

## Purpose / Big Picture

EDHB currently has a Pixi-rendered board, but core run controls and detailed readouts still live in ordinary DOM panels outside the canvas. After this change, the browser starter is a single canvas-first tactical surface: the board, run controls, selected-tile actions, tower stats, wave progress, and notices all appear inside Pixi. A contributor can run `npm run dev`, open the Vite URL, start or pause the run from canvas controls, select a tile, inspect the starter tower's cost/range/damage stats, build through a Pixi button, and watch the wave percentage update from snapshot data.

This work also proves whether `@pixi/ui` is useful for EDHB's HUD direction from GitHub issue #6. The implementation must keep backend simulation rules authoritative: frontend UI code may enqueue public commands and read snapshots, but it must not mutate `GameState` or import simulation systems.

## Progress

- [x] (2026-05-03 19:38Z) Created this ExecPlan after reviewing issue #6, the existing Pixi starter, snapshot types, content definitions, and control-document boundaries.
- [x] (2026-05-03 19:39Z) Installed `@pixi/ui@^2.3.2` and inspected its `FancyButton` and `ProgressBar` declarations before wiring controls.
- [x] (2026-05-03 19:40Z) Extended public snapshots with `towerCatalog`, `TowerCatalogEntrySnapshot`, and wave progress fields.
- [x] (2026-05-03 19:40Z) Updated Vitest coverage for tower catalog stats, affordability, and wave progress.
- [x] (2026-05-03 19:46Z) Replaced the visible DOM UI with a Pixi-only HUD and select-then-build flow.
- [x] (2026-05-03 19:47Z) Updated root control documents to match the new browser-starter behavior and dependency.
- [x] (2026-05-03 19:47Z) Ran validation and recorded final outcomes.
- [x] (2026-05-03 20:10Z) Reviewed desktop and compact browser screenshots, fixed compact HUD overlap, reserved selected-panel button space, cleaned idle wave copy, and reduced selected-range visual weight.
- [x] (2026-05-03 20:10Z) Re-ran validation and captured updated desktop and mobile screenshots.
- [x] (2026-05-03 20:21Z) Captured plan-local before screenshots, fixed remaining desktop panel spacing and narrow-desktop top-bar overlap, captured after screenshots across desktop, narrow desktop, mobile, and mobile selected-tile states, and saved an after-implementation workflow video.
- [x] (2026-05-03 20:21Z) Updated `AGENTS.md`, `PLANS.md`, `README.md`, and `CODESTYLE.md` with durable `agent-browser`, screenshot, and video validation guidance for frontend-visible work.
- [x] (2026-05-03 20:31Z) Captured fresh before screenshots and video for the button alignment/padding review, updated `DESIGN.md`, `AGENTS.md`, `PLANS.md`, and `CODESTYLE.md` with a UX-professional-grade quality bar, centered compact and footer buttons, added consistent button insets, and captured after screenshots plus an after workflow video.

## Surprises & Discoveries

- Observation: The existing snapshot contains health, money, wave timers, board tiles, entities, notices, and tower instances, but it does not expose unbuilt tower catalog stats or an explicit wave percentage.
  Evidence: `src/backend/game/types.ts` defines `RunSnapshot` with `wave`, `board`, `enemies`, `towers`, `projectiles`, and `notices`, while `TowerContentDefinition` in `src/backend/game/content.ts` owns cost, damage, projectile speed, projectile radius, and projectile max age.

- Observation: `@pixi/ui` v2.3.2 exposes `FancyButton.onPress` and a `ProgressBar.progress` percentage setter, and both components accept generated Pixi `Graphics` views.
  Evidence: `node_modules/@pixi/ui/lib/FancyButton.d.ts` documents `button.onPress.connect(...)`; `node_modules/@pixi/ui/lib/ProgressBar.d.ts` documents `progress` as a percentage value and accepts `Graphics` backgrounds and fills.

- Observation: The first compact HUD layout placed controls, wave copy, and resource text too close together, and the selected-tile panel did not reserve vertical space for the Build Tower button.
  Evidence: Browser screenshots at 390x844 showed Start/Pause/Reset overlapping the resource row and wave label, plus the Build Tower button covering the final tower-stat row.

- Observation: The first desktop follow-up still left only a four-pixel gap between the top HUD panel and right-side selected-tile panel, and the 900px-wide layout let the Start button overlap the wave percentage.
  Evidence: `plans/06-pixi-canvas-hud/screenshots/before-implementation-1.png` shows the cramped desktop side-panel gap, and `plans/06-pixi-canvas-hud/screenshots/before-implementation-3.png` shows the narrow-desktop top-bar overlap.

- Observation: The next UI review found professional-polish issues even after overlap was resolved: compact top buttons were left-biased, desktop and narrow-desktop top buttons sat too close to the right panel edge, and the Build Tower button was edge-aligned instead of centered in its footer.
  Evidence: `plans/06-pixi-canvas-hud/screenshots/before-implementation-4.png`, `before-implementation-5.png`, and `before-implementation-6.png` show the current branch before the alignment pass.

## Decision Log

- Decision: Move all visible app controls and readouts into the Pixi canvas instead of keeping a DOM sidebar.
  Rationale: The user explicitly revised the scope so wave start, pause, reset, HUD information, and build actions all live in the canvas UI. The DOM remains only as the HTML document, stylesheet hook, script entry, and Pixi canvas mount.
  Date/Author: 2026-05-03 / Codex.

- Decision: Add snapshot fields for the tower catalog and wave progress.
  Rationale: The HUD must show tower cost, range, damage, fire rate, projectile stats, and wave percentage. Copying those values into frontend constants would violate the repository rule that render-relevant gameplay values belong in snapshots.
  Date/Author: 2026-05-03 / Codex.

- Decision: Name the tower choices `towerCatalog` and `TowerCatalogEntrySnapshot`.
  Rationale: The data is a run-facing catalog of tower types available to the player, not a command option list or already-built tower list. The name will still fit when EDHB gains multiple tower types.
  Date/Author: 2026-05-03 / Codex.

- Decision: Change tile clicks from immediate build to selection first.
  Rationale: A canvas HUD with a Build Tower button needs a selected tile context. Selection also gives the player a chance to inspect tower cost and range before spending money.
  Date/Author: 2026-05-03 / Codex.

- Decision: Add an explicit `HUD_PANEL_GAP` and a narrow-desktop top-bar layout.
  Rationale: Panel spacing should be a deliberate layout rule, not an accidental four-pixel remainder from top-panel height math. Narrow desktop widths still have room for the right-side selected-tile panel, but the top bar needs a taller two-row control layout so the wave percentage and buttons do not collide.
  Date/Author: 2026-05-03 / Codex.

- Decision: Add a UX quality bar to `DESIGN.md` and enforce centered or intentionally railed button placement with shared padding constants.
  Rationale: The remaining issues were not hard rendering bugs; they were product-design polish failures. Control documents need to require a professional UX review, and the HUD code needs named spacing rules so button placement, footer alignment, and panel padding are deliberate across breakpoints.
  Date/Author: 2026-05-03 / Codex.

## Outcomes & Retrospective

Implemented the Pixi-only canvas HUD. The visible DOM UI is now a single canvas mount; Start, Pause/Resume, Reset, selected-tile details, tower stats, Build Tower, wave percentage, and notices are drawn inside Pixi. `@pixi/ui` was a clean fit for generated-graphics `FancyButton` controls and the wave `ProgressBar`.

Validation passed with `npm run validate`: strict typecheck, 30 Vitest tests, package build, and frontend build all completed successfully. A Vite dev server started at `http://127.0.0.1:5173/`, and `curl -I http://127.0.0.1:5173/` returned HTTP 200.

Remaining follow-up: this canvas-only starter is not a final accessible UI. A future plan should decide whether to add hidden DOM accessibility mirrors, keyboard navigation, or a separate debug/accessibility shell.

Follow-up UI validation fixed the screenshot issues found after the initial implementation. Compact top-panel rows now separate title/status, resources, controls, and wave progress. The compact selected-tile panel keeps tower stats above a reserved Build Tower button footer, idle runs show `Wave 0/20`, and the selected-tile range preview is lighter so it reads as contextual feedback instead of dominating the board.

Second follow-up UI validation fixed the remaining panel-spacing issues. Desktop now keeps a visible gap between the top HUD and right-side selected-tile panel. The 900px narrow-desktop layout now gives the top bar enough height to put controls below the wave progress row, avoiding overlap. Mobile screenshots still show clean vertical spacing and selected-tile controls.

Third follow-up UI validation raised the project standard and corrected the remaining button placement issues. `DESIGN.md` now defines a UX quality bar for frontend work, and the HUD uses shared internal padding, centered compact control groups, a right-side top-control rail with real inset on desktop, and centered Build Tower footer actions. The after screenshots show improved balance at 1280x720, 900x700, 390x844, mobile selected-tile, and desktop selected-tile states.

## Context and Orientation

The current browser starter is served by Vite from `index.html` and `src/frontend/main.ts`. `index.html` owns a visible topbar, DOM control buttons, a Pixi mount element, and a DOM side readout. `src/frontend/main.ts` creates a Pixi `Application`, appends its canvas to the stage host, renders board/path/range/entity layers, advances a `RunController`, handles pointer clicks, and mirrors snapshot data into the DOM.

The authoritative runtime is under `src/backend`. External callers use `RunController.enqueueCommand`, `RunController.tick`, and `RunController.getSnapshot`. The simulation mutates `GameState`; snapshots are copy-safe public views. The frontend must use public commands and snapshots rather than importing mutable simulation internals.

`PRODUCT.md` currently says the Pixi starter uses DOM controls and a side readout around the canvas. `ARCHITECTURE.md` describes DOM controls plus Pixi canvas input. `DESIGN.md` says the starter should remain board-first and that compact controls, snapshot counters, and debug views should be restrained. `CODESTYLE.md` requires file headers, comments for named functions, clear boundary comments, and `npm run validate` before completion.

`@pixi/ui` is a Pixi UI component library. For Pixi v8, use the v2 line. This plan uses `FancyButton` for clickable controls and `ProgressBar` for wave percentage.

## Plan of Work

First, add the dependency. Run `npm install @pixi/ui@^2.3.2`, then inspect the installed type declarations in `node_modules/@pixi/ui/lib/index.d.ts` or package subtypes to confirm constructor options and event names. Preserve `pixi.js` as the existing renderer dependency.

Second, extend the snapshot contract. In `src/backend/game/types.ts`, add `TowerCatalogEntrySnapshot` with `towerType`, `cost`, `range`, `fireRate`, `damage`, `projectileSpeed`, `projectileRadius`, `projectileMaxAge`, and `canAfford`. Add `towerCatalog: TowerCatalogEntrySnapshot[]` to `RunSnapshot`. Extend `WaveSnapshot` with `currentWaveEnemyCount`, `spawnedEnemyCount`, `clearedEnemyCount`, and `progressRatio`.

In `src/backend/game/snapshot.ts`, import `DEFAULT_GAME_CONTENT` or suitable content helpers and build `towerCatalog` from the supported tower definitions. `canAfford` is true when `state.player.money >= cost`. Build wave progress from the current authored wave and current state. For idle state, use `currentWaveEnemyCount: null`, `spawnedEnemyCount: 0`, `clearedEnemyCount: 0`, and `progressRatio: 0`. For an active or complete selected wave, compute `spawnedEnemyCount` as the wave's enemy count minus `state.wave.remainingEnemies`, `clearedEnemyCount` as spawned minus the count of active enemies from the same single active wave model, and `progressRatio` as cleared divided by current wave enemy count, clamped from 0 to 1. Because EDHB currently runs one wave at a time and only the current drone wave can be active, active enemy count can use `state.enemies.filter((enemy) => !enemy.dead && !enemy.reachedGoal).length`.

Third, update tests in `tests/simulation.test.ts`. Add assertions that a fresh `RunController` snapshot exposes one starter catalog entry with all current tower content stats and `canAfford: true`; then spend money down far enough through valid builds or a custom state and assert affordability changes. Add wave snapshot assertions before run start, immediately after `startRun`, after a fast-leak wave clears, and when the final wave is complete.

Fourth, replace the frontend UI. Simplify `index.html` so visible app markup is only the Pixi mount. Update `src/frontend/styles.css` so the body and mount fill the viewport and no DOM panel styling remains. Rewrite `src/frontend/main.ts` around Pixi layers: board, path, range, entity, selection, and HUD. The HUD is screen-space and redrawn or relaid out whenever the snapshot, selection, pause state, or canvas size changes. Use `@pixi/ui` `FancyButton` instances for Start, Pause/Resume, Reset, and Build Tower. Use a `ProgressBar` for `snapshot.wave.progressRatio`.

The frontend state contains `selectedTileId: TileId | null`, `paused`, the latest `RunSnapshot`, the latest `BoardLayout`, and `latestNotice`. Board pointer clicks select the clicked tile and do not enqueue build directly. The Build Tower button enqueues `{ type: "buildTower", tileId: selectedTileId, towerType: selectedCatalogEntry.towerType }`, ticks once, refreshes the snapshot, and keeps or clears selection depending on whether the tile became blocked. The Start button enqueues `startRun` and ticks once. Pause toggles the frontend pause flag. Reset creates a new `RunController`, clears selection and notices, and rerenders. Buttons should disable when their action is invalid, such as Start when the run is not ready or Build when no buildable selected tile exists.

HUD pointer events must not fall through to board selection. Prefer attaching board selection to the Pixi stage or canvas only when the event target is not within the HUD layer, or track HUD bounds and ignore canvas pointer events inside those rectangles. The build button must not accidentally select the board underneath it.

Fifth, update docs. `README.md`, `PRODUCT.md`, `ROADMAP.md`, `DESIGN.md`, `ARCHITECTURE.md`, and `AGENTS.md` should describe the Pixi-only HUD, `@pixi/ui`, the new snapshot-backed tower catalog and wave percentage, and the fact that DOM panels are no longer the starter's visible UI. Keep limitations honest: this is still a local development surface, not a deployed game or final accessibility solution.

## Concrete Steps

From `/home/caleb/EDHB`:

    npm install @pixi/ui@^2.3.2
    npm run typecheck
    npm test
    npm run build
    npm run build:frontend
    npm run validate

For manual smoke validation, run:

    npm run dev -- --host 127.0.0.1

Open the local Vite URL. The canvas should fill the app surface. Start, Pause/Resume, Reset, tile selection, and Build Tower must all be visible inside the canvas.

## Validation and Acceptance

Acceptance for the snapshot contract: `npm test` includes focused assertions that `RunSnapshot.towerCatalog` exposes all starter tower stats and affordability, and `RunSnapshot.wave.progressRatio` reports 0 before a wave, advances as enemies clear, and reaches 1 for a cleared wave.

Acceptance for the browser starter: `npm run build:frontend` must compile the Pixi-only HUD. In the dev server, the app must show no visible DOM topbar, side readout, or DOM controls. The Pixi HUD must show status, health, money, wave number, wave percentage, enemy count, selected tile information, tower cost, range, fire rate, damage, projectile speed, projectile radius, projectile max age, and latest notices. A tile click selects a tile without building. Pressing Build Tower builds only through `RunController.enqueueCommand`. Pressing HUD buttons must not select a board tile behind the HUD.

Acceptance for docs: root control documents must match current behavior. `PRODUCT.md` should present the Pixi-only HUD as current product truth. `ARCHITECTURE.md` should describe canvas controls and snapshot-backed catalog/progress fields. `DESIGN.md` should update component guidance for canvas HUD panels. `README.md` and `AGENTS.md` should mention `@pixi/ui` and keep validation commands accurate.

## Idempotence and Recovery

The npm install step is safe to repeat. If a frontend rewrite fails typechecking, keep backend snapshot tests passing and iterate on `src/frontend/main.ts` until `npm run build:frontend` succeeds. If `@pixi/ui` APIs differ from expectations, inspect installed type declarations and use the smallest compatible subset: Pixi containers, graphics-backed button views, `FancyButton.onPress`, and `ProgressBar.progress`.

Do not revert unrelated user changes if the worktree becomes dirty during implementation. Use `git status --short` before final reporting.

## Artifacts and Notes

Issue #6 asks to explore `https://github.com/pixijs/ui` because it could be useful for frontend HUD work. This plan turns the exploration into a concrete canvas HUD slice while preserving the command/snapshot boundary.

Final validation evidence:

    npm run validate
    # typecheck passed
    # 2 test files passed, 30 tests passed
    # package build passed
    # frontend build passed

    curl -I http://127.0.0.1:5173/
    # HTTP/1.1 200 OK

Follow-up validation evidence:

    npm run validate
    # typecheck passed
    # 2 test files passed, 30 tests passed
    # package build passed
    # frontend build passed

    npm run dev -- --host 127.0.0.1
    # Vite served http://127.0.0.1:5173/
    # Screenshots captured:
    # /tmp/edhb-pixi-hud-fixed-desktop.png
    # /tmp/edhb-pixi-hud-fixed-selected.png
    # /tmp/edhb-pixi-hud-fixed-mobile.png
    # /tmp/edhb-pixi-hud-fixed-mobile-selected.png

Plan-local visual evidence:

    plans/06-pixi-canvas-hud/screenshots/before-implementation-1.png
    # 1280x720 before the final spacing fix; top and selected panels were too close.

    plans/06-pixi-canvas-hud/screenshots/before-implementation-2.png
    # 390x844 mobile before the final spacing fix; used as a regression baseline.

    plans/06-pixi-canvas-hud/screenshots/before-implementation-3.png
    # 900x700 before the final spacing fix; Start overlapped the wave percentage.

    plans/06-pixi-canvas-hud/screenshots/after-implementation-1.png
    # 1280x720 after the final spacing fix; desktop panel gap is visually comfortable.

    plans/06-pixi-canvas-hud/screenshots/after-implementation-2.png
    # 900x700 after the final spacing fix; top-bar controls no longer overlap wave progress.

    plans/06-pixi-canvas-hud/screenshots/after-implementation-3.png
    # 390x844 after the final spacing fix; mobile layout remains clean.

    plans/06-pixi-canvas-hud/screenshots/after-implementation-4.png
    # 390x844 selected-tile state after the final spacing fix; Build Tower is clear.

    plans/06-pixi-canvas-hud/videos/after-implementation-1.webm
    # Desktop workflow video after the final spacing fix; demonstrates select, build, and start controls.

UX quality pass evidence:

    plans/06-pixi-canvas-hud/screenshots/before-implementation-4.png
    # 1280x720 before button alignment and padding polish; top controls were too close to the right panel edge.

    plans/06-pixi-canvas-hud/screenshots/before-implementation-5.png
    # 900x700 before button alignment and padding polish; top controls needed a clearer rail and padding rhythm.

    plans/06-pixi-canvas-hud/screenshots/before-implementation-6.png
    # 390x844 before button alignment and padding polish; top controls were left-biased.

    plans/06-pixi-canvas-hud/videos/before-implementation-1.webm
    # Before video baseline for the button alignment and padding review.

    plans/06-pixi-canvas-hud/screenshots/after-implementation-5.png
    # 1280x720 after button polish; top controls have right inset and Build Tower is centered.

    plans/06-pixi-canvas-hud/screenshots/after-implementation-6.png
    # 900x700 after button polish; top controls are aligned to a clear rail with padding.

    plans/06-pixi-canvas-hud/screenshots/after-implementation-7.png
    # 390x844 after button polish; top controls are centered in the panel.

    plans/06-pixi-canvas-hud/screenshots/after-implementation-8.png
    # 390x844 selected-tile state after button polish; Build Tower is centered in the selected panel footer.

    plans/06-pixi-canvas-hud/screenshots/after-implementation-9.png
    # 1280x720 selected-tile state after button polish; footer action is centered and readable.

    plans/06-pixi-canvas-hud/videos/after-implementation-2.webm
    # After video for the centered select, build, and start workflow.

Revision note: on 2026-05-03, the plan was updated after screenshot review found lingering desktop spacing and narrow-desktop overlap issues. The change records the visual artifacts, the `HUD_PANEL_GAP` and narrow-top-bar decision, and the new repository-wide browser evidence guidance.

Revision note: on 2026-05-03, the plan was updated again after UX review found button centering and container-padding issues. The change records the new design quality bar, the before and after artifacts, and the alignment/padding implementation decisions.

## Interfaces and Dependencies

In `src/backend/game/types.ts`, define:

    export interface TowerCatalogEntrySnapshot {
      towerType: TowerTypeId;
      cost: number;
      range: number;
      fireRate: number;
      damage: number;
      projectileSpeed: number;
      projectileRadius: number;
      projectileMaxAge: number;
      canAfford: boolean;
    }

`RunSnapshot` gains:

    towerCatalog: TowerCatalogEntrySnapshot[];

`WaveSnapshot` gains:

    currentWaveEnemyCount: number | null;
    spawnedEnemyCount: number;
    clearedEnemyCount: number;
    progressRatio: number;

The frontend dependency is `@pixi/ui@^2.3.2`. It is used only in `src/frontend` and does not affect the backend simulation package API beyond the snapshot additions above.

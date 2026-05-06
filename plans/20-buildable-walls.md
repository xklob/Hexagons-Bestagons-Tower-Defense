# Implement Buildable Walls

This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds.

This plan follows `PLANS.md` in the repository root. It is saved at `plans/20-buildable-walls.md`, using the next two-digit filename prefix and no number in this title.

## Purpose / Big Picture

Issue #36 asks for buildable walls: cheap blockers that can be built, sold, upgraded into regular towers, and auto-built by double-clicking an empty tile. After this change, players and tests can use a low-cost wall as a temporary pathing tool without committing to a full tower immediately. A wall costs `3` money, blocks paths exactly like other placed towers, sells for half its investment rounded down, and converts into any current regular tower by paying the regular tower's base cost minus the wall's investment.

Someone can see the feature working in the Pixi starter by selecting an empty buildable tile and building a wall, double-clicking another empty buildable tile to auto-build a wall, selecting a wall to sell it, and selecting a wall to convert it into a basic, laser, missile, or boost tower. The backend proof is through `RunController` tests that show walls share the existing build path validation and reroute behavior while conversion keeps the same tile blocked and only changes the placed tower's type and stats.

## Progress

- [x] (2026-05-06T15:58:22Z) Read GitHub issue #36. The issue is open, labeled `feature request`, has no comments, and asks for cheap buildable walls that can be sold or upgraded to regular towers, plus double-click empty-tile auto-build.
- [x] (2026-05-06T15:58:22Z) Inspected the current build, sell, upgrade, tower content, snapshot, HUD, board renderer, frontend input, and root control-document surfaces.
- [x] (2026-05-06T15:58:22Z) Clarified the product decisions with the user: walls cost `3`, conversion can target any current regular tower, conversion credits wall investment toward the target tower cost, and the UI should reuse the existing HUD rather than run Stitch mockups.
- [x] (2026-05-06T15:58:22Z) Wrote this ExecPlan to disk. Implementation has not started.
- [ ] Capture baseline browser screenshots and video before editing frontend-visible code.
- [ ] Implement backend wall content, snapshots, conversion command, and tests.
- [ ] Implement frontend wall build, double-click auto-build, wall rendering, conversion controls, and tests.
- [ ] Update root control documents that describe current product behavior, architecture, roadmap phase, and interaction design.
- [ ] Capture after browser screenshots and video, run `review-ui-screenshots`, run full validation, and perform the final code-file line-count review.

## Surprises & Discoveries

The current build flow already has the right pathing semantics. `src/backend/simulation/towerCommands.ts` previews a blocked tile, rejects builds that would remove the future spawn path or any active enemy's route, commits the blocked tile, updates `board.currentPath`, increments `board.pathVersion`, and reroutes active enemies. Walls should reuse this exact `buildTower` path instead of adding a separate wall placement system.

The current sell flow also already fits walls. Selling refunds `calculateTowerSellRefund(tower.totalInvested)`, removes the tower, frees the tile, recomputes the board path, increments `board.pathVersion`, and reroutes active enemies. With a wall cost of `3`, the v1 sell refund is `1`.

The current upgrade command is a numeric level-up command. Issue #36 uses "upgraded to regular towers" to mean type conversion from a wall into a tower, not simply wall level 2. A dedicated `convertWall` command is clearer and avoids overloading `upgradeTower` with a target tower type that regular upgrades do not need.

`src/backend/game/types.ts` is already close to the 600-line guideline at 567 lines. This feature needs public type additions, so the implementation must keep that file concise and record the final line-count review. If it crosses 600 lines or becomes maintainability-risky, recommend a concrete type split or helper extraction and pause for explicit user approval before doing that extra refactor.

The HUD currently has four hardcoded tower picker buttons. Adding a fifth button without changing positioning will overflow the non-compact selected panel because the content width is about 268 pixels and five `58`-pixel buttons plus gaps need about 322 pixels. The implementation should make tower picker layout data-driven and centered by row instead of adding another hardcoded x offset.

## Decision Log

- Decision: Add `wall` as a tower type with a `wall` attack kind.
  Rationale: Walls occupy tiles, block paths, appear in tower snapshots, sell through tower economy, and convert into towers. Modeling them as placed towers lets them reuse existing board occupancy, pathfinding, snapshot, and frontend selection paths.
  Date/Author: 2026-05-06 / Caleb and Codex.

- Decision: Set wall cost to `3`.
  Rationale: The user selected the recommended cheap-but-not-free price. It is low enough for tactical blocking while still making placement, selling, and conversion economy visible in tests.
  Date/Author: 2026-05-06 / Caleb and Codex.

- Decision: Convert walls into any current regular tower by paying only the target tower's base cost minus the wall's current investment.
  Rationale: The user selected conversion with credit. A wall converted into a basic tower costs `7` more after the `3` wall cost, and the resulting tower has `totalInvested: 10`, matching a directly built basic tower.
  Date/Author: 2026-05-06 / Caleb and Codex.

- Decision: Use a dedicated `convertWall` command instead of extending `upgradeTower`.
  Rationale: Existing upgrades advance one placed tower to the next numeric level. Wall conversion changes tower type and needs a target tower type, so a separate command keeps public API intent, validation notices, and tests clear.
  Date/Author: 2026-05-06 / Codex.

- Decision: Do not use `.agents/skills/ui-mockups/SKILL.md` for this feature.
  Rationale: The user chose to reuse the existing HUD. This is a gameplay and small HUD extension, not a new visual direction. The plan still requires before/after screenshots, videos, and `review-ui-screenshots` because frontend-visible behavior changes.
  Date/Author: 2026-05-06 / Caleb and Codex.

## Outcomes & Retrospective

Pending. This section must be updated after implementation milestones and final validation. The initial outcome is only that the plan exists on disk; no product code has been changed yet.

## Context and Orientation

EDHB is a TypeScript prototype for a 2D hex tower-defense game. The backend simulation is authoritative: callers submit public `GameCommand` values through `RunController.enqueueCommand`, advance time with `RunController.tick`, and inspect read-only `RunSnapshot` values with `RunController.getSnapshot`. The Pixi frontend renders snapshots and enqueues commands, but it must not mutate `GameState` or duplicate gameplay constants that snapshots can expose.

Tower content currently lives in `src/backend/game/content.ts`. Tower state, command, notice, and snapshot types live in `src/backend/game/types.ts`. Derived economy helpers live in `src/backend/game/towerEconomy.ts`, and derived tower level stats live in `src/backend/game/towerStats.ts`. The build, sell, upgrade, targeting, economy, board-occupancy, and active-enemy reroute command handlers live in `src/backend/simulation/towerCommands.ts`.

The current frontend tower workflow is split across `src/frontend/gameApp.ts`, `src/frontend/selection.ts`, `src/frontend/hudRenderer.ts`, `src/frontend/hudControls.ts`, `src/frontend/hudFormatters.ts`, and `src/frontend/boardRenderer.ts`. `FrontendGameApp` stores the selected tile id and selected tower type, routes pointer events, and enqueues public backend commands. `HudRenderer` draws canvas panels and text. `HudControlSet` owns persistent `@pixi/ui` buttons and places them on each render. `BoardRenderer` draws board tiles, towers, tower ranges, enemies, projectiles, and selection feedback from snapshots.

Root control documents are part of the feature. `PRODUCT.md` must change because current capabilities and frontend workflows will include buildable walls and wall conversion. `ARCHITECTURE.md` must change because the public command set, tower-content model, command-to-snapshot flow, and frontend interaction flow will include wall conversion. `ROADMAP.md` should mention buildable walls in the current phase because they become part of the near-term pathing, economy, and browser-playable surface. `DESIGN.md` should mention the stable interaction pattern: double-click empty tile to auto-build a wall and wall conversion controls in the selected action panel. `CODESTYLE.md` does not need a rule change, but its existing file-header, symbol-comment, line-count, and validation rules apply.

## Interfaces and Dependencies

Do not add a new runtime dependency, frontend framework, rendering stack, persistence layer, or event bus. Use the existing TypeScript, Pixi.js, `@pixi/ui`, Vite, Vitest, `agent-browser`, and repo-local `review-ui-screenshots` workflows.

In `src/backend/game/types.ts`, extend public types like this:

    export type TowerTypeId = "basic" | "laser" | "missile" | "boost" | "wall";
    export type RegularTowerTypeId = Exclude<TowerTypeId, "wall">;
    export type TowerAttackKind = "bullet" | "laser" | "missile" | "boost" | "wall";

    export interface WallAttackDefinition {
      kind: "wall";
    }

    export type TowerAttackDefinition =
      | BulletAttackDefinition
      | LaserAttackDefinition
      | MissileAttackDefinition
      | BoostAttackDefinition
      | WallAttackDefinition;

    export interface ConvertWallCommand {
      type: "convertWall";
      towerId: EntityId;
      targetTowerType: RegularTowerTypeId;
      commandId?: string;
    }

    export interface TowerConversionOptionSnapshot {
      targetTowerType: RegularTowerTypeId;
      cost: number;
      canAfford: boolean;
    }

Add `ConvertWallCommand` to `GameCommand`, and add `conversionOptions: TowerConversionOptionSnapshot[]` to `TowerSnapshot`. For non-wall towers, `conversionOptions` must be an empty array. For walls, it must contain four options in this order: `basic`, `laser`, `missile`, `boost`.

Add structured conversion rejection notice codes:

    "convertRejectedInvalidTower"
    "convertRejectedNotWall"
    "convertRejectedInvalidTarget"
    "convertRejectedInsufficientMoney"
    "convertRejectedRunTerminal"

Update `src/frontend/constants.ts` `NOTICE_TEXT` with human-facing copy for those codes.

In `src/backend/game/content.ts`, add wall content after the existing regular towers so the tower catalog order remains `basic`, `laser`, `missile`, `boost`, `wall`:

    wall: {
      towerType: "wall",
      cost: 3,
      range: 0,
      fireRate: 0,
      attack: { kind: "wall" }
    }

Also export a runtime regular-tower list for conversion validation:

    export const REGULAR_TOWER_TYPES = ["basic", "laser", "missile", "boost"] as const satisfies readonly RegularTowerTypeId[];

Export any new public types or helpers from `src/index.ts` when frontend code, tests, or package users need them. Keep frontend imports on the public package barrel when practical.

## Plan of Work

Start by creating baseline browser evidence because this feature changes visible frontend behavior. Use `agent-browser` to capture the unchanged Pixi starter before frontend-visible edits. The baseline must include a selected buildable tile, the current tower picker, a placed regular tower, and an active run where tiles can be selected. Save screenshots and a workflow video under `plans/20-buildable-walls/`.

Implement backend behavior first. Add `wall` to the content and type model, make `getTowerLevelStats("wall", 1)` return non-attacking wall stats, and add a helper such as `getTowerMaxLevel(towerType)` so walls expose `maxLevel: 1` while regular towers keep `maxLevel: 5`. Update `getNextTowerUpgradeCost` to return `null` for walls. As a result, `upgradeTower` on a wall should use the existing `upgradeRejectedMaxLevel` behavior and the frontend should not show the normal Upgrade button for walls.

Add a conversion economy helper in `src/backend/game/towerEconomy.ts`:

    export function calculateWallConversionCost(wallInvested: number, targetTowerType: RegularTowerTypeId): number

For v1, it should return `Math.max(0, getTowerDefinition(targetTowerType).cost - wallInvested)`. With the selected wall cost, conversion costs are Basic `7`, Laser `22`, Missile `32`, and Boost `27`.

Add `convertWall` handling in `src/backend/simulation/towerCommands.ts`. The handler must reject terminal runs, missing towers, non-wall towers, invalid targets including `wall`, and insufficient money. A valid conversion must keep the same tower id, tile id, position, board blockage, current path, path version, active enemy routes, projectiles, and combat effects. It spends the conversion cost, changes `towerType` to the target type, sets `level` to `1`, sets `totalInvested` to the target tower's base cost, applies level 1 target stats, resets `cooldownRemaining` to `0`, and sets targeting to default targeting for attacking towers or `null` for boost towers.

Update snapshots in `src/backend/game/snapshot.ts`. Wall catalog entries and wall tower snapshots should expose `attackKind: "wall"`, `damage: null`, projectile fields as `null`, `fireRateMultiplier: null`, no normal upgrade preview, and conversion options only on placed walls. Conversion option affordability should use current player money and the backend conversion cost helper.

Update combat and targeting assumptions. `src/backend/simulation/combat.ts` should skip any tower with `targeting === null` or an attack kind that does not fire, so walls never attack and boost towers remain support-only. `src/backend/game/towerStats.ts` `getEffectiveFireRate` should continue to consider only boost towers; walls must not change another tower's fire rate.

Then implement frontend behavior. `FrontendGameApp` should default to the current basic tower build selection, allow selecting Wall from the build picker, and add a `dblclick` canvas listener. The double-click handler must ignore HUD hit areas, ignore setup/editor mode, find the empty buildable board tile under the pointer, select that tile, find the wall catalog entry, check affordability through existing snapshot-backed helper logic, enqueue `buildTower` with `towerType: "wall"`, and step one fixed tick. A single click should still only select a tile.

Refactor HUD tower picker controls from hardcoded four fields to a data-driven list that can include five tower types. Preserve the existing regular tower row on non-compact layouts and add the Wall button as a centered second row, or use a row-centering helper that produces the same result without hardcoded offsets. On compact layouts, center rows so buttons stay inside the selected panel; do not let labels overflow button bounds. The selected tower type alpha and enabled state should still reflect snapshot-backed choices.

Add wall-specific selected-tower UI. When a placed wall is selected, the info panel should identify it as a Wall, show tile id, level `1/1`, refund `+1`, and short copy that it blocks paths and can convert. The action panel should hide target-mode controls and the normal Upgrade button, show four conversion buttons with labels like `Basic -7`, and keep Sell available while the run is `ready` or `running`. Conversion buttons should be disabled when the matching `conversionOptions` entry says `canAfford: false`.

Update `BoardRenderer` so walls draw as blockers rather than attack/support towers. Walls should not draw a range ring. The wall body should be visually distinct from pathing, enemies, and attack towers, using the existing restrained palette or a new semantic color in `src/frontend/constants.ts`.

Update formatter and selection helpers so wall stats read correctly. Wall catalog stats should not show support fire rate copy. Placed wall stat rows should not show damage, fire rate, projectile, boost, targeting, or upgrade-preview fields. The build button label should say `Build Wall` when Wall is selected and keep the existing labels for regular towers.

Finally, update docs, run validation, capture after evidence, and perform the required line-count review. If `src/backend/game/types.ts` or any changed non-test code file exceeds or approaches 600 lines enough to make future work harder, record a recommendation and pause before performing extra refactor work.

## Milestones

### Milestone 1: Baseline Browser Evidence

Before any frontend-visible code edits, start the unchanged app with `npm run dev`. Load the browser workflow with `agent-browser skills get core`. Capture desktop, narrow, and mobile screenshots of the current selected tile and selected tower states, plus a short video showing the current single-click select and tower build workflow. Save artifacts at:

- `plans/20-buildable-walls/screenshots/before-selected-empty-desktop.png`
- `plans/20-buildable-walls/screenshots/before-selected-empty-narrow.png`
- `plans/20-buildable-walls/screenshots/before-selected-empty-mobile.png`
- `plans/20-buildable-walls/screenshots/before-placed-tower-desktop.png`
- `plans/20-buildable-walls/videos/before-build-workflow.webm`

Record exact viewport sizes and any capture limitations in `Progress` or `Surprises & Discoveries`.

### Milestone 2: Backend Wall and Conversion Semantics

Add the wall content, public types, economy helpers, snapshot fields, conversion command, and simulation tests. At the end of this milestone, a headless `RunController` test should prove that building a wall spends `3`, blocks a tile through the normal path validation, selling refunds `1`, and converting the same wall into a basic tower spends `7` while keeping the same id and tile.

### Milestone 3: Frontend Wall Controls and Double-Click Shortcut

Add the Wall build option, wall-specific selected-tower panel, conversion buttons, and double-click auto-build. At the end of this milestone, a browser user should be able to double-click a valid empty tile and see a wall appear without first choosing Wall from the picker, then select that wall and convert it into any affordable regular tower.

### Milestone 4: Documentation and Visual Review

Update root docs and capture after screenshots and video. Use `review-ui-screenshots` to compare the before and after artifacts. The expected visual difference is a new wall build path, wall rendering, and wall conversion controls, not a broad HUD redesign. Fix overlapping text, clipped buttons, weak disabled states, off-center rows, unreadable conversion labels, or board/HUD regressions before final validation.

### Milestone 5: Full Validation and Line-Count Review

Run `npm run validate`, then run the hand-written non-test code-file line-count inventory. Record results in this ExecPlan before calling the implementation complete.

## Concrete Steps

Run commands from `/home/caleb/EDHB`.

1. Confirm the worktree with:

       git status --short --branch

2. Capture baseline browser evidence:

       agent-browser skills get core
       npm run dev

   Use the printed Vite URL with `agent-browser`. Capture the before screenshots and video listed in Milestone 1.

3. Edit backend files:

   - `src/backend/game/types.ts`: add wall, regular tower, conversion command, conversion snapshot, and notice types.
   - `src/backend/game/content.ts`: add `REGULAR_TOWER_TYPES` and wall content.
   - `src/backend/game/towerEconomy.ts`: add conversion cost helper.
   - `src/backend/game/towerStats.ts`: add per-type max-level behavior and wall level stats.
   - `src/backend/game/snapshot.ts`: expose wall snapshots and conversion options.
   - `src/backend/simulation/towerCommands.ts`: dispatch and implement `convertWall`.
   - `src/backend/simulation/combat.ts`: ensure non-targeting towers do not fire.
   - `src/index.ts`: export new public types or helpers needed outside backend internals.

4. Add or update backend tests in `tests/simulation.test.ts`.

5. Edit frontend files:

   - `src/frontend/gameApp.ts`: add double-click handling and a `convertSelectedWall` callback.
   - `src/frontend/types.ts`: add the conversion callback signature and any regular-tower type import.
   - `src/frontend/selection.ts`: add small helpers for wall conversion option lookup and wall build eligibility if needed.
   - `src/frontend/hudControls.ts`: make tower picker layout data-driven, add wall button state, and add conversion buttons.
   - `src/frontend/hudRenderer.ts`: draw wall-specific selected tile and action panel text.
   - `src/frontend/hudFormatters.ts`: format wall catalog and placed wall rows.
   - `src/frontend/boardRenderer.ts`: draw wall bodies with no range ring.
   - `src/frontend/constants.ts`: add wall notice text and any wall color or button sizing constant.

6. Add or update frontend helper tests in `tests/frontendHelpers.test.ts`.

7. Update root docs: `PRODUCT.md`, `ARCHITECTURE.md`, `ROADMAP.md`, and `DESIGN.md`.

8. Run focused tests if useful:

       npm run test:unit

9. Run full validation:

       npm run validate

10. Capture after browser evidence at the same viewport sizes:

       plans/20-buildable-walls/screenshots/after-selected-empty-desktop.png
       plans/20-buildable-walls/screenshots/after-wall-selected-desktop.png
       plans/20-buildable-walls/screenshots/after-wall-conversion-buttons-desktop.png
       plans/20-buildable-walls/screenshots/after-wall-selected-narrow.png
       plans/20-buildable-walls/screenshots/after-wall-selected-mobile.png
       plans/20-buildable-walls/videos/after-wall-build-convert-workflow.webm

11. Run `review-ui-screenshots` over before and after artifacts and record findings.

12. Run the line-count review:

       { rg --files src dev scripts -g '*.ts' -g '*.tsx' -g '*.js' -g '*.jsx' -g '*.mjs' -g '*.css' -g '*.html'; printf '%s\n' index.html vite.config.ts vitest.config.ts; } | sort -u | xargs wc -l | sort -nr

13. Update `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` with validation output, visual artifact paths, line-count findings, and any remaining follow-up recommendations.

## Validation and Acceptance

Backend acceptance requires these behaviors:

- `RunSnapshot.towerCatalog` includes `wall` after the four regular towers, with cost `3`, attack kind `wall`, no damage/projectile/boost stats, and affordability based on current money.
- `buildTower` with `towerType: "wall"` spends `3`, creates a placed wall, blocks the tile, updates future spawn paths and active enemy reroutes with the same rules as regular tower placement, and rejects no-path or occupied-tile placements through existing build notices.
- A placed wall has `level: 1`, `maxLevel: 1`, `totalInvested: 3`, `sellRefund: 1`, `upgradeCost: null`, `canAffordUpgrade: false`, `nextUpgradePreview: null`, `targeting: null`, and four conversion options.
- `sellTower` removes a wall, refunds `1`, frees the tile, recomputes the board path, increments `board.pathVersion`, and reroutes active enemies.
- `convertWall` on a wall converts to basic, laser, missile, or boost by spending the conversion cost, preserving tower id and tile id, preserving board blockage and `board.pathVersion`, setting target level 1 stats, setting `totalInvested` to the target base cost, and using default targeting for attacking towers or `null` for boost.
- Conversion rejection notices cover terminal runs, missing towers, non-wall towers, invalid targets, and insufficient money.
- Walls never fire, never create projectiles or combat effects, never damage enemies, never boost tower fire rate, and reject targeting commands as unsupported.

Frontend acceptance requires these behaviors:

- A visible Wall build option exists in the existing selected-tile HUD and does not overflow desktop, narrow, or mobile layouts.
- The Build button label matches the selected build type, including `Build Wall` when Wall is selected.
- Double-clicking a valid empty buildable tile during locked setup auto-builds a wall through the public `buildTower` command and leaves single-click selection behavior intact.
- Double-clicking HUD areas, setup/editor mode, non-buildable tiles, blocked tiles, occupied enemy tiles, or unaffordable wall placements does not create a wall.
- Selecting a wall shows wall identity, refund, and conversion controls instead of attacking tower targeting controls or normal upgrade controls.
- Conversion buttons are labeled with backend snapshot costs and are disabled when unaffordable.
- Wall rendering is visually distinct, has no range ring, and does not obscure the route, enemies, projectiles, or selected-tile highlight.

Documentation acceptance requires root docs to match the implemented behavior without claiming production persistence, a new renderer, or a complete balance model. `PRODUCT.md` describes current wall behavior and frontend workflow. `ARCHITECTURE.md` describes the command and snapshot boundary for wall conversion. `ROADMAP.md` places buildable walls in the current phase. `DESIGN.md` records the stable double-click and conversion-control interaction expectations.

Validation acceptance requires `npm run validate` to pass and the line-count review to be recorded. If any changed hand-written non-test file is over 600 lines, or if any changed non-test file is near enough to the limit that the next related feature would make it hard to understand, record a concrete refactor or split recommendation and get explicit user approval before doing that follow-up.

## Idempotence and Recovery

This change is additive and safe to retry. If a build or conversion command is rejected, it should leave money, towers, board occupancy, path version, active enemy routes, projectiles, and combat effects unchanged except for the structured notice. If browser capture fails, record the limitation and keep backend validation moving, but do not call frontend-visible work complete without either successful screenshots/videos or a documented blocker.

Do not reset or discard unrelated user changes. If implementation starts from a dirty worktree, inspect the diff, stage only intended files, and work with user edits instead of reverting them. If `src/backend/game/types.ts` crosses the 600-line threshold during implementation, do not silently split or refactor beyond the approved feature scope; report the recommendation and wait for approval.

## Artifacts and Notes

Planned before artifacts:

- `plans/20-buildable-walls/screenshots/before-selected-empty-desktop.png`
- `plans/20-buildable-walls/screenshots/before-selected-empty-narrow.png`
- `plans/20-buildable-walls/screenshots/before-selected-empty-mobile.png`
- `plans/20-buildable-walls/screenshots/before-placed-tower-desktop.png`
- `plans/20-buildable-walls/videos/before-build-workflow.webm`

Planned after artifacts:

- `plans/20-buildable-walls/screenshots/after-selected-empty-desktop.png`
- `plans/20-buildable-walls/screenshots/after-wall-selected-desktop.png`
- `plans/20-buildable-walls/screenshots/after-wall-conversion-buttons-desktop.png`
- `plans/20-buildable-walls/screenshots/after-wall-selected-narrow.png`
- `plans/20-buildable-walls/screenshots/after-wall-selected-mobile.png`
- `plans/20-buildable-walls/videos/after-wall-build-convert-workflow.webm`

Validation transcripts, screenshot review findings, and line-count review output must be added here as implementation proceeds.

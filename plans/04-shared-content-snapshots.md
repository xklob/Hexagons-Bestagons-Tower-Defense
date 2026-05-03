# Expose Shared Content Through Snapshots

This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds.

This plan follows `PLANS.md` in the repository root. It is saved at `plans/04-shared-content-snapshots.md`, using the next available two-digit prefix after the existing plans.

## Purpose / Big Picture

EDHB currently has a small backend simulation and a Pixi.js frontend starter. Both sides know some of the same gameplay numbers, such as the default hex radius, starter tower range, and drone maximum health. Duplicating those numbers makes the browser surface brittle because a backend rule can change without the rendered output changing with it.

After this change, backend content definitions are the single source for default board, tower, enemy, player, and wave numbers. The frontend does not query a new service and does not import mutable simulation internals. It reads render-relevant values from `RunSnapshot`, the same public snapshot boundary it already uses for board cells, enemies, towers, and projectiles. A contributor can see the behavior by running `npm run validate` and by starting `npm run dev`; the starter should still render the same board and combat scene, but without its own copies of gameplay constants.

## Progress

- [x] (2026-05-03 03:03Z) Read `PLANS.md`, checked the clean git state, and inspected the current duplication in `src/backend/game/createDefaultGameState.ts`, `src/backend/simulation/Simulation.ts`, and `src/frontend/main.ts`.
- [x] (2026-05-03 03:03Z) Created this ExecPlan with the decision to centralize content in backend game code and expose render-relevant values through snapshots.
- [x] (2026-05-03 03:09Z) Added typed default content definitions in `src/backend/game/content.ts`.
- [x] (2026-05-03 03:09Z) Refactored default state construction and simulation rules to read the default content definitions.
- [x] (2026-05-03 03:09Z) Extended snapshot types and snapshot building so board, tower, enemy, and projectile snapshots carry the render-relevant values currently duplicated in the frontend.
- [x] (2026-05-03 03:09Z) Updated the Pixi frontend starter to render from snapshot values instead of local gameplay constants.
- [x] (2026-05-03 03:09Z) Added a focused public snapshot test; `npm test` passed with 19 tests.
- [x] (2026-05-03 03:09Z) Updated `README.md`, `PRODUCT.md`, and `ARCHITECTURE.md` to describe the content and snapshot boundary.
- [x] (2026-05-03 03:10Z) Ran `npm run validate`; typecheck, tests, package build, and frontend build all passed.

## Surprises & Discoveries

- Observation: The frontend duplicates exactly the kind of values called out in GitHub issue #5.
  Evidence: `src/frontend/main.ts` defines `WORLD_TILE_RADIUS = 32`, `STARTER_TOWER_RANGE = 125`, and `DRONE_MAX_HP = 18`; the backend defines the corresponding board radius and simulation stats in `src/backend/game/createDefaultGameState.ts` and `src/backend/simulation/Simulation.ts`.

- Observation: The first focused verification passed after the snapshot contract changed.
  Evidence: `npm test` completed with `Test Files  2 passed (2)` and `Tests  19 passed (19)`.

- Observation: The full repository validation passed after adding the package-barrel type exports.
  Evidence: `npm run validate` completed successfully with `Tests  19 passed (19)` and Vite reported `built in 215ms`.

## Decision Log

- Decision: Do not add a backend query endpoint for this issue.
  Rationale: The current Pixi starter creates a `RunController` directly in the browser and already renders from `RunSnapshot`. A query endpoint would introduce a client/server architecture that EDHB does not otherwise have.
  Date/Author: 2026-05-03 / Codex

- Decision: Use snapshots, not frontend imports of static content, as the primary frontend boundary.
  Rationale: Static imports would remove duplicate constants, but rendering should reflect the actual current run state. Per-run snapshots are already the project boundary for frontend rendering and tests.
  Date/Author: 2026-05-03 / Codex

- Decision: Keep the content definitions in TypeScript rather than JSON for this change.
  Rationale: The current repository has no content loading pipeline. TypeScript definitions keep the change small, typed, and compatible with existing build and test commands while still creating one source of truth.
  Date/Author: 2026-05-03 / Codex

- Decision: Export `EnemyTypeId`, `TowerTypeId`, `EntityId`, and `RunStatus` from `src/index.ts`.
  Rationale: The public snapshot and state types now expose enemy and tower type ids more directly. Re-exporting the ids keeps the package barrel coherent for TypeScript consumers.
  Date/Author: 2026-05-03 / Codex

## Outcomes & Retrospective

The implementation is complete. `src/backend/game/content.ts` now owns the default board, player, wave, tower, projectile, and enemy numbers. Default state construction and simulation systems consume that content. `RunSnapshot` now carries board tile radius, tower type and range, enemy type, enemy maximum health, enemy radius, and projectile radius. The Pixi starter uses those snapshot fields for layout, range rings, enemy health bars, enemy circles, and projectile dots instead of local gameplay constants.

`README.md`, `PRODUCT.md`, and `ARCHITECTURE.md` were updated to describe the current snapshot contract and content boundary. Full validation passed with `npm run validate`. No follow-up work is required for GitHub issue #5 unless the next step is to expand content authoring beyond TypeScript records.

## Context and Orientation

EDHB is a TypeScript prototype for a hex tower-defense game. The backend simulation is authoritative: it owns mutable `GameState`, applies commands, moves enemies and projectiles, resolves combat, and builds copy-safe `RunSnapshot` values. The Pixi frontend starter in `src/frontend/main.ts` creates a `RunController`, sends public commands, and redraws from snapshots.

The relevant files are:

- `src/backend/game/createDefaultGameState.ts`, which builds the default board, player resources, and wave state.
- `src/backend/simulation/Simulation.ts`, which owns ordered gameplay systems and currently stores starter tower, projectile, and drone numbers as file constants.
- `src/backend/game/types.ts`, which defines mutable state types and public snapshot types.
- `src/backend/game/snapshot.ts`, which copies mutable state into `RunSnapshot`.
- `src/frontend/main.ts`, which currently duplicates a few gameplay constants for rendering.
- `PRODUCT.md`, which says what EDHB currently exposes to users and contributors.
- `ARCHITECTURE.md`, which describes durable code boundaries and the snapshot/rendering flow.

For this plan, "content" means the static game numbers that describe the current default board, starter tower, drone enemy, starting player resources, and default wave. "Snapshot" means the read-only data returned by `RunController.getSnapshot()`. "Render-relevant" means a value the frontend needs to draw the current run accurately, such as board hex radius, tower range, enemy maximum health, enemy radius, or projectile radius.

`PRODUCT.md` is in scope because `RunSnapshot` exposes more current state after this change. `ARCHITECTURE.md` is in scope because the module map and configuration boundary change when content definitions move into a dedicated module. `ROADMAP.md` and `DESIGN.md` are not expected to change because this work does not alter future priorities or stable visual language.

## Plan of Work

First, add `src/backend/game/content.ts`. This module will define small typed records for the default board, player, wave, starter tower, and drone enemy. It will export `DEFAULT_GAME_CONTENT` plus helper functions for looking up tower and enemy definitions by type id.

Next, refactor `src/backend/game/createDefaultGameState.ts` so board dimensions, tile radius, entrance, goal, starting health, starting money, total enemy count, and spawn interval come from `DEFAULT_GAME_CONTENT`. Add `tileRadius` to `BoardState` so the value belongs to the run state, not to the frontend.

Then, refactor `src/backend/simulation/Simulation.ts` so tower costs and combat stats come from the tower definition and spawned drone stats come from the enemy definition. If projectile lifetime is tower content, store it on `TowerState` and use it when creating projectiles.

After the backend state is content-driven, extend public snapshots in `src/backend/game/types.ts` and `src/backend/game/snapshot.ts`. `BoardSnapshot` should include `tileRadius`. `TowerSnapshot` should include `towerType` and `range`. `EnemySnapshot` should include `enemyType`, `maxHp`, and `radius`. `ProjectileSnapshot` should include `radius`.

Then update `src/frontend/main.ts` to remove local gameplay constants. `buildLayout` should use `currentSnapshot.board.tileRadius`. Tower range rings should use `tower.range`. Enemy health bars should use `enemy.maxHp`, enemy circles should use `enemy.radius`, and projectile dots should use `projectile.radius`. Frontend-only constants such as colors and frame catch-up limits remain in frontend code.

Finally, add or update tests in `tests/` to prove the public snapshot contract exposes these values, update `PRODUCT.md` and `ARCHITECTURE.md`, and run the full validation command.

## Concrete Steps

Work from the repository root:

    cd /home/caleb/EDHB

Create and edit files with normal repository tooling. After the implementation, run:

    npm run validate

Expected validation shape:

    npm run typecheck
    npm test
    npm run build
    npm run build:frontend

Each command should complete without errors. The Vitest output should show all behavior tests passing.

Final validation result from 2026-05-03:

    npm run validate
    npm run typecheck
    npm test
    Test Files  2 passed (2)
    Tests  19 passed (19)
    npm run build
    npm run build:frontend
    vite v8.0.10 building client environment for production...
    721 modules transformed.
    built in 215ms

If visually checking the frontend, run:

    npm run dev

Open the local Vite URL printed by the command. The board should still render, the Start Wave button should spawn enemies, clicking buildable tiles should place towers, range rings should appear around towers, and enemy health bars/projectiles should render during combat.

## Validation and Acceptance

Acceptance is reached when `npm run validate` passes and a reviewer can confirm that `src/frontend/main.ts` no longer defines gameplay copies of board tile radius, starter tower range, drone maximum health, or projectile radius. The frontend should instead consume those values from `RunSnapshot`.

The new or updated tests should prove that a public `RunController` snapshot contains the default board tile radius, starter tower type and range, drone type, drone maximum health, drone radius, and projectile radius. These tests fail or are impossible before the snapshot contract changes because the fields do not exist on snapshot types.

`PRODUCT.md` acceptance: the Snapshots and Notices capability should mention that snapshots include render-relevant board and entity stats, not just entity lists.

`ARCHITECTURE.md` acceptance: the codemap should include the new content module, and the configuration section should no longer say gameplay constants are scattered code constants.

## Idempotence and Recovery

The changes are additive and refactoring-oriented. Running tests and builds repeatedly is safe. If an edit fails partway through, inspect `git diff`, complete the missing type or snapshot updates, and rerun `npm run typecheck` before broader validation. No destructive migration or data conversion is involved.

If the frontend build fails after backend snapshot types change, search for stale property assumptions in `src/frontend/main.ts` and `src/frontend/lib.ts`. If tests fail because serialized snapshots changed, update assertions only when the new fields match the intended public contract described above.

## Artifacts and Notes

The initial issue context came from GitHub issue #5, which asks for shared data between frontend and backend because duplicated constants are brittle. The chosen implementation keeps frontend rendering snapshot-driven, matching existing architecture.

Initial duplicate constants:

    src/backend/game/createDefaultGameState.ts: TILE_SIZE = 32
    src/backend/simulation/Simulation.ts: STARTER_TOWER_RANGE = 125, ENEMY_MAX_HP = 18, ENEMY_RADIUS = 10, STARTER_PROJECTILE_RADIUS = 4
    src/frontend/main.ts: WORLD_TILE_RADIUS = 32, STARTER_TOWER_RANGE = 125, DRONE_MAX_HP = 18

## Interfaces and Dependencies

No new npm dependencies are required.

At the end of the implementation, `src/backend/game/content.ts` should export:

    DEFAULT_GAME_CONTENT
    getTowerDefinition(towerType: TowerTypeId): TowerContentDefinition
    getEnemyDefinition(enemyType: EnemyTypeId): EnemyContentDefinition

`BoardState` and `BoardSnapshot` should expose:

    tileRadius: number

`TowerSnapshot` should expose:

    towerType: TowerTypeId
    range: number

`EnemySnapshot` should expose:

    enemyType: EnemyTypeId
    maxHp: number
    radius: number

`ProjectileSnapshot` should expose:

    radius: number

Revision note: Created the initial plan before implementation so the source-of-truth decision, affected files, validation path, and control-document updates are recorded while work proceeds.

Revision note: Updated progress after adding the content module, snapshot fields, frontend rendering changes, focused tests, and root documentation so the living plan reflects the current implementation state before final validation.

Revision note: Updated the plan after final validation and package-barrel type export cleanup so progress, discoveries, decisions, concrete command evidence, and outcomes reflect the completed work.

# Architecture: EDHB

This document maps the stable structure of EDHB and the boundaries contributors should preserve.

## System Overview

EDHB is a TypeScript prototype for a 2D hex tower-defense game. The codebase is organized around an authoritative backend simulation, immutable snapshots that callers can inspect, and a small Pixi.js frontend starter that renders those snapshots.

External callers enqueue commands. The backend simulation consumes those commands at tick boundaries, mutates `GameState`, and produces `RunSnapshot` for tests, scenario tooling, and frontend rendering.

## Codemap

- `src/index.ts` - Public package exports for backend simulation APIs.
- `src/backend/game/RunController.ts` - Public command, tick, and snapshot API.
- `src/backend/game/content.ts` - Typed default board, player, twenty-wave run, tower, enemy, and projectile content definitions.
- `src/backend/game/createDefaultGameState.ts` - Default board, player, wave-sequence metadata, and initial state construction.
- `src/backend/game/types.ts` - Shared command, state, entity, notice, and snapshot types.
- `src/backend/game/snapshot.ts` - Converts mutable state into read-only snapshot data.
- `src/backend/game/scenario.ts` - Public scenario runner for scheduled commands, trace frames, and final snapshots.
- `src/backend/simulation/Simulation.ts` - Ordered tick orchestration and current game-rule systems.
- `src/backend/simulation/waves.ts` - Wave-sequence start, countdown, spawning, and auto-advance helpers.
- `src/backend/simulation/pathing.ts` - Axial hex-grid BFS pathfinding.
- `src/backend/simulation/collision.ts` - Swept segment-against-circle collision helper.
- `src/backend/simulation/constants.ts` - Simulation tick constants.
- `src/backend/math/` - Small vector and hex-coordinate helpers.
- `src/frontend/main.ts` - Pixi.js and `@pixi/ui` starter that renders snapshots, canvas HUD, and public command controls.
- `src/frontend/styles.css` - Full-viewport browser mount styling for the canvas starter.
- `index.html` - Vite entry point for the browser starter.
- `vite.config.ts` - Vite dev-server and static frontend-build configuration.
- `tests/` - Vitest behavior coverage for the public flow and key simulation internals.
- `plans/` - Durable ExecPlans for substantial work.
- `CODESTYLE.md` - Code formatting, naming, commenting, and code-file documentation standards.

## Main Flows

### Command to Snapshot

1. A caller enqueues a `GameCommand` with `RunController.enqueueCommand`.
2. `RunController.tick` drains queued commands and calls `Simulation.tick`.
3. `Simulation` applies commands, updates systems in a fixed order, and mutates `GameState`.
4. `RunController` rebuilds a `RunSnapshot`.
5. The caller reads `RunController.getSnapshot()`.

### Frontend Interaction

1. `src/frontend/main.ts` creates a `RunController` through the public package barrel.
2. Pixi board input selects tiles, while `@pixi/ui` HUD buttons enqueue `GameCommand` values such as `startRun` and `buildTower`.
3. The frontend advances the controller with `FIXED_DT`.
4. The frontend redraws board cells, paths, towers, enemies, projectiles, selected-tile highlights, canvas controls, wave percentage, tower catalog stats, and notices from the latest `RunSnapshot`.
5. Human-facing notice text is created in the frontend from structured `SimulationNotice` codes.

### Wave Sequence

1. A `startRun` command moves the run out of setup and schedules the first authored wave.
2. `src/backend/simulation/waves.ts` advances the current wave timer during the ordered simulation tick.
3. Wave 1 starts immediately; later waves wait for their authored delay after the previous wave has spawned and all active enemies have cleared.
4. Spawned enemies use the board path that is current at spawn time.
5. The run reaches `won` only after all authored waves are complete and no active enemies remain.

### Build and Reroute

1. A `buildTower` command names a tile.
2. The simulation previews that tile as blocked.
3. Pathfinding must find a route for future spawns from entrance to goal.
4. Every active enemy must also have a route from its current tile to the goal.
5. If all routes exist, the tower is committed and affected enemy routes are replaced.
6. If any route is impossible, the build is rejected with a `SimulationNotice`.

### Projectile Collision

1. A tower selects an enemy only to choose an aim direction.
2. The tower creates a free projectile with position, velocity, radius, and damage.
3. The projectile moves each tick without homing.
4. Collision checks the movement segment against active enemy collision circles.
5. The earliest intersected enemy receives damage.

### Scenario Replay

1. A caller defines a named scenario with a tick count and scheduled `GameCommand` values.
2. `runScenario` validates the tick count and command schedule.
3. For each tick, it enqueues commands scheduled for that tick in definition order.
4. It advances `RunController` once and records a compact trace frame from the latest `RunSnapshot`.
5. It returns the trace and final snapshot without exposing mutable `GameState`.

## Architectural Invariants

- The backend simulation is authoritative. Rendering, UI, and tests must not be required for game rules to run.
- Only simulation systems mutate `GameState`.
- External callers submit commands and read snapshots.
- No event bus, entity callback chain, or UI callback should drive authoritative simulation behavior.
- Human-facing UI strings do not belong in simulation state. The simulation emits structured `SimulationNotice` codes.
- Frontend code may translate notice codes, draw snapshots, and enqueue commands, but it must not mutate `GameState` directly.
- Frontend code should not copy gameplay constants such as tile radius, tower cost, tower range, tower damage, projectile stats, enemy health, or projectile radius. Render-relevant values belong in snapshots.
- Pathfinding must actually compute routes used by enemies; routes are not cosmetic.
- Projectiles are free objects and collision is based on their movement through space, not instant-hit damage.
- Tests should prefer public `RunController` behavior unless a low-level algorithm such as collision or pathfinding needs direct coverage.

## Boundaries & External Dependencies

The backend runtime dependency is TypeScript output running on modern Node or a JavaScript host. The browser starter adds `pixi.js` and `@pixi/ui` as runtime dependencies. Vite, Vitest, and TypeScript are development dependencies.

Frontend code should depend on public commands and snapshots. It should not import mutable simulation state or reach into systems to drive gameplay. Direct imports from `src/backend/simulation` are reserved for focused tests or future backend refactors.

## Cross-Cutting Concerns

### Determinism

Given the same initial state, command sequence, and tick count, EDHB should produce the same snapshots. Random generation is not part of the current implementation.

### Performance

The current implementation favors clarity while avoiding known bad patterns: it does not pathfind every tick, and projectile collision uses swept checks to avoid tunneling. Spatial indexing and object pooling are future optimizations, not current architecture.

### Configuration

Default gameplay content is centralized in `src/backend/game/content.ts` as TypeScript records. The frontend receives render-relevant content through `RunSnapshot`, including `towerCatalog` entries and `wave.progressRatio`; it does not query a backend service or import simulation internals for those values. Codex-specific defaults live in `.codex/config.toml`; do not use that file for application configuration.

### Code Style And Comments

`CODESTYLE.md` owns formatting, naming, and commenting standards for code files. Update it when project-wide code conventions or required comment coverage changes.

## How To Extend The System Safely

To add a command, extend `GameCommand`, handle it at the start of `Simulation.tick`, expose only the resulting state through `RunSnapshot`, and add behavior tests.

To add a tower or enemy type, add typed definitions first, route their behavior through existing ordered systems instead of callbacks, and expose any renderer-needed values through snapshots.

To add or tune wave content, edit the typed wave definitions in `src/backend/game/content.ts`. Keep sequencing behavior in `src/backend/simulation/waves.ts` and expose any frontend/debug fields through `RunSnapshot.wave`.

To add scenario coverage, define scheduled commands for `runScenario` and assert against trace frames or final snapshots rather than importing mutable simulation state.

To add frontend code, build it around `RunController.enqueueCommand` and `RunController.getSnapshot`. Keep Pixi rendering in `src/frontend/` unless a future ExecPlan introduces a more specific frontend structure.

## Open Questions

- When should TypeScript content definitions move to external data files?
- How much of `Simulation.ts` should split into separate system modules as behavior grows?
- Which frontend controls and overlays should become durable tools instead of starter code?

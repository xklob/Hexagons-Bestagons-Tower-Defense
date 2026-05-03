# Architecture: EDHB

This document maps the stable structure of EDHB and the boundaries contributors should preserve.

## System Overview

EDHB is a headless TypeScript simulation core for a 2D hex tower-defense game. The codebase is organized around a deterministic run controller, a mutable simulation state owned by ordered systems, and immutable snapshots that callers can inspect.

External callers enqueue commands. The simulation consumes those commands at tick boundaries, mutates `GameState`, and produces `RunSnapshot` for tests and future rendering.

## Codemap

- `src/index.ts` - Public package exports.
- `src/game/RunController.ts` - Public command, tick, and snapshot API.
- `src/game/createDefaultGameState.ts` - Default board, player, wave, and initial state construction.
- `src/game/types.ts` - Shared command, state, entity, notice, and snapshot types.
- `src/game/snapshot.ts` - Converts mutable state into read-only snapshot data.
- `src/game/scenario.ts` - Public scenario runner for scheduled commands, trace frames, and final snapshots.
- `src/simulation/Simulation.ts` - Ordered tick orchestration and current game-rule systems.
- `src/simulation/pathing.ts` - Axial hex-grid BFS pathfinding.
- `src/simulation/collision.ts` - Swept segment-against-circle collision helper.
- `src/simulation/constants.ts` - Simulation tick constants.
- `src/math/` - Small vector and hex-coordinate helpers.
- `tests/` - Vitest behavior coverage for the public flow and key simulation internals.
- `plans/` - Durable ExecPlans for substantial work.

## Main Flows

### Command to Snapshot

1. A caller enqueues a `GameCommand` with `RunController.enqueueCommand`.
2. `RunController.tick` drains queued commands and calls `Simulation.tick`.
3. `Simulation` applies commands, updates systems in a fixed order, and mutates `GameState`.
4. `RunController` rebuilds a `RunSnapshot`.
5. The caller reads `RunController.getSnapshot()`.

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

- The simulation is authoritative. Rendering, UI, and tests must not be required for game rules to run.
- Only simulation systems mutate `GameState`.
- External callers submit commands and read snapshots.
- No event bus, entity callback chain, or UI callback should drive authoritative simulation behavior.
- Human-facing UI strings do not belong in simulation state. The simulation emits structured `SimulationNotice` codes.
- Pathfinding must actually compute routes used by enemies; routes are not cosmetic.
- Projectiles are free objects and collision is based on their movement through space, not instant-hit damage.
- Tests should prefer public `RunController` behavior unless a low-level algorithm such as collision or pathfinding needs direct coverage.

## Boundaries & External Dependencies

The only runtime dependency today is TypeScript output running on modern Node or a future JavaScript host. Vitest and TypeScript are development dependencies.

Future frontend code should depend on commands and snapshots. It should not import mutable simulation state or reach into systems to drive gameplay.

## Cross-Cutting Concerns

### Determinism

Given the same initial state, command sequence, and tick count, EDHB should produce the same snapshots. Random generation is not part of the current implementation.

### Performance

The current implementation favors clarity while avoiding known bad patterns: it does not pathfind every tick, and projectile collision uses swept checks to avoid tunneling. Spatial indexing and object pooling are future optimizations, not current architecture.

### Configuration

Game constants are currently code constants. Codex-specific defaults live in `.codex/config.toml`; do not use that file for application configuration.

## How To Extend The System Safely

To add a command, extend `GameCommand`, handle it at the start of `Simulation.tick`, expose only the resulting state through `RunSnapshot`, and add behavior tests.

To add a tower or enemy type, add typed definitions first, then route their behavior through existing ordered systems instead of callbacks.

To add scenario coverage, define scheduled commands for `runScenario` and assert against trace frames or final snapshots rather than importing mutable simulation state.

To add frontend code later, build it around `RunController.enqueueCommand` and `RunController.getSnapshot`.

## Open Questions

- When should content definitions move from code constants to data files?
- How much of `Simulation.ts` should split into separate system modules as behavior grows?
- Which renderer will consume snapshots first?

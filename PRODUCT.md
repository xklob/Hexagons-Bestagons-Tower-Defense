# Product State: EDHB

`PRODUCT.md` is the durable source of truth for what EDHB does right now. It describes current user-visible and contributor-visible behavior, not roadmap intent.

## 1. Product Summary

EDHB is an early headless simulation prototype for a 2D hex tower-defense game. It is currently for developers and agents building the game rules before any frontend or renderer exists.

The product helps contributors run and validate deterministic tower-defense scenarios in TypeScript. A successful current outcome is a reproducible simulation run where commands create towers, start waves, reroute enemies, fire projectiles, apply damage, and expose the result through snapshots.

## 2. Users and Jobs To Be Done

- Simulation developers need a small, tested core that makes game-rule behavior explicit before UI decisions are made.
- Game designers need a place where tower, enemy, wave, pathing, and projectile rules can become executable and testable.
- Coding agents need durable root documents, an npm toolchain, and concrete validation commands so changes can be made without relying on chat context.

## 3. Current Capabilities

### Headless Run Controller

`Core`: `RunController` accepts queued simulation commands, advances the run by fixed ticks, and returns read-only snapshots. The current command set includes `buildTower` and `startWave`.

### 60 Hz Simulation

`Core`: The simulation exports `TICK_RATE = 60` and `FIXED_DT = 1 / 60`. The simulation is deterministic for the same initial state, command sequence, and tick count.

### Hex Pathfinding and Rerouting

`Core`: The default board uses axial hex coordinates. Builds preview the board, run pathfinding, and commit only when future spawned enemies and active enemies still have routes to the goal. If a tower is built on an enemy's projected route, the enemy reroutes when possible.

### Projectiles and Collision

`Core`: Starter towers fire free, non-homing projectiles. Projectiles use swept segment-against-circle collision so fast bullets do not pass through enemies between ticks. A projectile can hit a different enemy than the one that informed the initial aim.

### Damage and Economy

`Core`: Damage packets are applied in one system. Dead enemies are cleaned up and grant money rewards. Enemies that reach the goal reduce player health.

### Snapshots and Notices

`Core`: `RunSnapshot` exposes tick, time, status, health, money, board, path, towers, enemies, projectiles, and structured `SimulationNotice` records. Notices use stable codes such as `buildRejectedNoPath`; user-facing UI text is not part of the current simulation product.

### Scenario Replay Tooling

`Core`: `runScenario` accepts named TypeScript scenario definitions with scheduled `GameCommand` values, advances a `RunController` for a fixed number of ticks, and returns compact per-tick trace frames plus the final `RunSnapshot`. Scenario tooling is for deterministic engine tests and debugging, not for saved replay files or content authoring.

### Agent Runtime Defaults

`Core`: `.codex/config.toml` configures trusted Codex sessions for this repository with `gpt-5.5` as the default model.

## 4. Core Workflows

### Validate the Simulation

A contributor installs dependencies with `npm install`, runs `npm run validate`, and expects typechecking, tests, and build to pass. The workflow ends with proof that the TypeScript simulation package is healthy.

### Run a Headless Scenario

A caller creates a `RunController`, enqueues build and wave commands, advances ticks with `tick(FIXED_DT)`, and reads `getSnapshot()` to inspect the result. The workflow ends at a snapshot, not at a rendered screen.

### Run a Scenario Definition

A contributor defines a scenario with a name, tick count, and commands scheduled by tick, then calls `runScenario`. The workflow ends with a final snapshot and trace frames that can be compared in tests.

## 5. Product Constraints and Known Limits

- There is no frontend, renderer, audio layer, VFX layer, persistence, save/load system, editor, or deployed application.
- Only one small default board, one starter tower, one enemy type, and one deterministic wave are implemented.
- Scenario definitions are TypeScript-only helper objects; there is no data-file scenario format, replay viewer, or saved replay artifact.
- The simulation is built for deterministic local execution, not multiplayer networking or authoritative server deployment.
- `SimulationNotice` codes are not end-user copy. A future UI must translate them into readable messages.
- The current pathfinding is unweighted BFS over axial hex neighbors. Terrain weights, flying enemies, and per-enemy movement rules are not implemented.

## 6. Non-Goals

EDHB is not currently trying to provide a playable browser game, a content authoring tool, a complete tower-defense ruleset, or a rendering framework choice. Those are roadmap concerns.

## 7. Relationship To Other Control Documents

- `README.md` explains setup, commands, and the current package shape.
- `ROADMAP.md` captures future product direction.
- `DESIGN.md` captures future visual and interaction language.
- `ARCHITECTURE.md` captures code boundaries and invariants.
- `PLANS.md` explains how ExecPlans must be written and maintained.
- `AGENTS.md` explains repository-specific guidance for coding agents.

When current behavior changes, update this file in the same change.

## 8. Open Questions

- What does `EDHB` stand for in product-facing copy?
- Which rendering stack should eventually consume simulation snapshots?
- How rich should the TypeScript scenario suite and first content set be before frontend work begins?

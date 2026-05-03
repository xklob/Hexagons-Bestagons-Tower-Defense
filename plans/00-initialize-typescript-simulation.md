# Initialize EDHB as a TypeScript simulation core

This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds.

This file follows `PLANS.md` in the repository root.

## Purpose / Big Picture

EDHB starts as an agent-forward template with no language toolchain or runtime code. After this work, the repository is a TypeScript project with a tested headless tower-defense simulation core. A contributor can install dependencies, run validation, and inspect deterministic simulation behavior without any frontend or rendering framework.

## Progress

- [x] (2026-05-02 18:30Z) Read the shared architecture session and extracted the core decisions: fixed tick loop, commands in, simulation-owned mutation, snapshots out, and no simulation event bus.
- [x] (2026-05-02 18:38Z) Resolved plan revisions with the user: use 60 Hz, real pathfinding, enemy rerouting, free projectiles, and swept projectile collision.
- [x] (2026-05-02 18:50Z) Added npm, TypeScript, Vitest, strict TypeScript configuration, and package scripts.
- [x] (2026-05-02 18:54Z) Implemented the headless simulation slice and behavior tests.
- [x] (2026-05-02 18:56Z) Rewrote root control documents around EDHB's current product, roadmap, design direction, architecture, and agent guidance.
- [x] (2026-05-02 18:59Z) Ran final validation with `npm run validate`; typecheck, 9 Vitest tests, and build passed.
- [x] (2026-05-02 19:20Z) Addressed review findings for active enemy reroutes and final-segment projectile collisions; `npm run validate` passed with 11 Vitest tests.

## Surprises & Discoveries

- Observation: The shared ChatGPT page did not expose the conversation in the normal rendered body, but the raw HTML included embedded conversation data that could be parsed.
  Evidence: The recovered conversation contained the tick order, command/snapshot model, and feasibility notes that shaped this implementation.

- Observation: The repository already had Node and npm available.
  Evidence: `node --version` returned `v25.8.1` and `npm --version` returned `11.13.0`.

## Decision Log

- Decision: Use TypeScript with npm and Vitest.
  Rationale: The user chose TypeScript and selected npm plus Vitest during planning.
  Date/Author: 2026-05-02 / Codex

- Decision: Use 60 Hz fixed simulation.
  Rationale: The user explicitly preferred 60 Hz and was not concerned about underpowered hardware.
  Date/Author: 2026-05-02 / Codex

- Decision: Keep the first implementation headless.
  Rationale: The user wants backend and simulation work before frontend or rendering framework decisions.
  Date/Author: 2026-05-02 / Codex

- Decision: Use axial hex BFS pathfinding for the first board.
  Rationale: It proves actual route calculation and enemy movement without adding a pathfinding dependency before terrain weights or richer movement rules exist.
  Date/Author: 2026-05-02 / Codex

- Decision: Build commands reroute enemies when possible and reject only when required routes become impossible.
  Rationale: The user clarified that building on an enemy's projected path should cause rerouting, not automatic rejection.
  Date/Author: 2026-05-02 / Codex

- Decision: Use free, non-homing projectiles with swept segment collision.
  Rationale: The user rejected instant-hit bullets and wanted bullets that can collide with enemies other than the original target. Swept collision prevents tunneling at high speed.
  Date/Author: 2026-05-02 / Codex

## Outcomes & Retrospective

The repository is now initialized as EDHB instead of a generic agent-forward template. It has a strict TypeScript npm toolchain, a tested headless simulation core, real axial hex pathfinding, enemy rerouting after valid builds, free non-homing projectiles with swept collision, ordered damage/reward cleanup, snapshots, and updated root control documents. `npm run validate` passed after implementation and review fixes with 11 Vitest tests.

## Context and Orientation

The repository now represents EDHB, a headless TypeScript simulation core for a 2D hex tower-defense game. The public entry point is `src/index.ts`. `src/game/RunController.ts` owns the public command, tick, and snapshot workflow. `src/simulation/Simulation.ts` owns the ordered tick systems. `src/simulation/pathing.ts` computes routes on the axial hex board. `src/simulation/collision.ts` provides swept projectile collision.

The root control documents are part of the implementation. `PRODUCT.md` describes current behavior. `ROADMAP.md` describes future direction. `DESIGN.md` records future interface direction without claiming a current UI. `ARCHITECTURE.md` records code boundaries and invariants. `AGENTS.md` records contributor commands and simulation rules.

## Plan of Work

First, add npm, strict TypeScript configuration, Vitest, and package scripts so the repository has a canonical validation path. Next, implement a small but real simulation: default board, pathfinding, commands, rerouting, wave spawning, movement, tower firing, free projectile collision, damage, rewards, cleanup, and snapshots. Then add tests for pathfinding, valid builds, rerouting, no-path rejection, occupied-tile rejection, projectile collision, anti-tunneling, rewards, and deterministic replay. Finally, rewrite the control documents so the repository no longer describes a generic template.

## Concrete Steps

From the repository root:

    npm install
    npm run typecheck
    npm test
    npm run build
    npm run validate

Expected result: each command exits successfully. `npm test` should report all simulation tests passing.

## Validation and Acceptance

The change is accepted when `npm run validate` passes and a reviewer can confirm these behaviors in tests:

- A valid tower build creates a tower.
- A build on an active enemy's projected route reroutes the enemy when a future path exists.
- A build is rejected only when required future paths are impossible.
- A build on an enemy's current tile is rejected.
- Pathfinding returns actual hex routes and enemies move along them.
- Free projectiles use swept collision and can hit a different enemy than the initially aimed one.
- Damage, cleanup, and rewards happen through the ordered tick.
- Replaying the same command sequence produces the same snapshots.

The documentation is accepted when `README.md`, `PRODUCT.md`, `ROADMAP.md`, `DESIGN.md`, `ARCHITECTURE.md`, and `AGENTS.md` describe EDHB's current TypeScript simulation state without claiming frontend capabilities that do not exist.

## Idempotence and Recovery

The commands are safe to rerun. `npm install` refreshes dependencies from `package-lock.json`. `npm run validate` may recreate `dist/`, which is ignored by git. If validation fails, fix the failing code or tests and rerun `npm run validate`.

## Artifacts and Notes

The important artifacts are the TypeScript source under `src/`, the behavior tests under `tests/`, the npm package files, and the rewritten control documents.

## Interfaces and Dependencies

The public package exports `RunController`, `createDefaultGameState`, `buildSnapshot`, `findPath`, `findSegmentCircleIntersection`, `TICK_RATE`, `FIXED_DT`, and shared public types. The only development dependencies are TypeScript and Vitest. There are no runtime dependencies.

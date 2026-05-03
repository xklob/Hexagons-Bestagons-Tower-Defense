# Add scenario replay tooling

This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds.

This file follows `PLANS.md` in the repository root. Save this file at `plans/02-scenario-replay-tooling.md`.

## Purpose / Big Picture

EDHB already has a deterministic headless tower-defense simulation, but scenario tests are currently hand-written loops inside individual test cases. After this work, engine developers can define a named scenario with scheduled commands, run it through the public `RunController` API for a fixed number of ticks, and inspect a compact trace plus final snapshot. This makes longer replay and regression tests easier to write without adding a frontend, persistence layer, or data-file authoring workflow.

## Progress

- [x] (2026-05-03 01:21Z) Confirmed the working tree is clean, inventoried the current files, and verified that `plans/02-scenario-replay-tooling.md` is the next numbered ExecPlan path.
- [x] (2026-05-03 01:23Z) Added `src/game/scenario.ts` with scenario definitions, trace frames, validation, and `runScenario`, then exported the API from `src/index.ts`.
- [x] (2026-05-03 01:24Z) Added Vitest coverage for scenario execution, determinism, same-tick command ordering, rejected-command traces, active reroutes, custom initial state factories, and invalid definitions.
- [x] (2026-05-03 01:25Z) Updated `README.md`, `PRODUCT.md`, `ROADMAP.md`, `ARCHITECTURE.md`, and `AGENTS.md` so the control documents match the implemented scenario capability.
- [x] (2026-05-03 01:25Z) Ran `npm run validate`; typecheck, 18 Vitest tests across 2 files, and build passed.

## Surprises & Discoveries

- Observation: No implementation surprises were found.
  Evidence: `npm test` passed after adding the scenario tests, and `npm run validate` passed after documentation updates.

## Decision Log

- Decision: Keep scenarios as TypeScript definitions instead of JSON or another data format.
  Rationale: The chosen scope is incremental engine-developer tooling. TypeScript definitions reuse existing command and snapshot types without introducing a content data layer before the roadmap calls for one.
  Date/Author: 2026-05-03 / Codex

- Decision: Run scenarios only through `RunController`.
  Rationale: The architecture requires external callers to enqueue commands and read snapshots rather than mutate `GameState` directly. The runner should prove that boundary remains useful for tests and future tools.
  Date/Author: 2026-05-03 / Codex

## Outcomes & Retrospective

Scenario replay tooling is implemented. Engine developers can now define named TypeScript scenarios with scheduled public commands, run them through `runScenario`, inspect one trace frame per tick, and assert against the final public snapshot. The implementation stayed on the `RunController` boundary and did not add a renderer, persistence layer, data-file schema, or runtime dependency.

## Context and Orientation

EDHB is a headless TypeScript simulation core for a 2D hex tower-defense game. `src/game/RunController.ts` is the public facade: callers enqueue `GameCommand` values, advance ticks, and read `RunSnapshot`. `src/game/types.ts` defines the mutable `GameState`, public command shapes, snapshots, and structured notices. `src/simulation/Simulation.ts` owns the ordered gameplay systems. `tests/simulation.test.ts` currently contains the behavior coverage.

The root control documents constrain this work. `PRODUCT.md` says the current product has no frontend, renderer, persistence, editor, or deployed application, and only one default board, tower, enemy, and deterministic wave exist. `ROADMAP.md` lists scenario fixtures as a near-term priority before frontend work. `ARCHITECTURE.md` says future tools should use commands and snapshots, not mutable simulation internals. `DESIGN.md` has no current UI to update. `AGENTS.md` and `PLANS.md` require this ExecPlan and `npm run validate` for simulation changes.

## Plan of Work

Add `src/game/scenario.ts` with a top-of-file comment, the public scenario types, a `runScenario` function, and small private validation helpers. A `ScenarioDefinition` contains a name, a non-negative integer tick count, scheduled commands, and an optional initial-state factory. For each tick from zero up to `ticks - 1`, the runner enqueues every command whose `atTick` equals the current tick in the same order it appears in the definition, advances `RunController` once, then records a compact trace frame from the latest snapshot. The runner returns the scenario name, final snapshot, and trace.

Export `runScenario` and the scenario types from `src/index.ts`. Do not add runtime dependencies. Do not introduce a frontend, persistence layer, JSON schema, or saved replay file format.

Add `tests/scenario.test.ts` for scenario-runner behavior. Tests should use the public package exports except where a custom initial state is needed through `createDefaultGameState`. They must prove that command scheduling works, identical scenarios are deterministic, same-tick command order is preserved, rejected commands appear in trace notices, and invalid definitions throw `RangeError`.

Update `README.md` with a short scenario-runner example. Update `PRODUCT.md` to describe scenario tooling as current contributor-visible behavior. Update `ROADMAP.md` to mark scenario fixtures as present and keep future replay/debug viewers as later opportunities. Update `ARCHITECTURE.md` with the new module in the codemap and a short scenario-runner flow. Update `AGENTS.md` because its `src/game/` ownership summary now needs to include scenario tooling.

## Concrete Steps

From the repository root:

    rg --files --hidden -g '!.git/**'
    npm run validate

Expected result after implementation: typecheck, all Vitest tests, and build pass.

## Validation and Acceptance

The feature is accepted when a developer can import `runScenario`, pass a named scenario with scheduled `buildTower` and `startWave` commands, and receive a final `RunSnapshot` plus one trace frame per executed tick. The scenario tests must prove deterministic output for identical definitions and must show rejected command notices in trace frames using stable `SimulationNotice` codes rather than human-facing text.

Documentation is accepted when `README.md`, `PRODUCT.md`, `ROADMAP.md`, `ARCHITECTURE.md`, and `AGENTS.md` describe the scenario-runner capability without claiming a renderer, persistence layer, or complete content authoring system.

## Idempotence and Recovery

The implementation is additive. If validation fails, fix the reported TypeScript or test issue and rerun `npm run validate`. The runner does not write files, mutate global state, or depend on wall-clock time, so scenarios can be rerun safely.

## Artifacts and Notes

Validation evidence from 2026-05-03:

    npm run validate
    # typecheck passed
    # Test Files  2 passed (2)
    # Tests       18 passed (18)
    # build passed

## Interfaces and Dependencies

In `src/game/scenario.ts`, define and export `ScenarioCommand`, `ScenarioDefinition`, `ScenarioTraceFrame`, `ScenarioResult`, and `runScenario`. The runner depends only on existing local modules: `RunController`, `createDefaultGameState`, and shared types from `src/game/types.ts`.

## Revision Notes

- 2026-05-03 / Codex: Created the plan before implementation so scenario replay tooling can be reviewed and resumed from a self-contained file.
- 2026-05-03 / Codex: Recorded completed implementation, documentation updates, and validation evidence.

# EDHB

EDHB is a headless TypeScript simulation core for a 2D hex tower-defense game. The current repository focuses on backend game rules only: deterministic ticks, pathfinding, enemy movement, tower builds, projectile collision, damage, rewards, and snapshots that future interfaces can render.

There is no web, canvas, or rendering framework yet. Frontend work is intentionally deferred until the simulation is useful and well tested.

## Current Capabilities

- Runs a fixed-step tower-defense simulation at `60 Hz`.
- Accepts queued commands such as `buildTower` and `startWave`.
- Builds starter towers only when future spawned enemies and active enemies still have valid routes to the goal.
- Uses axial hex-grid pathfinding with enemy rerouting after valid board changes.
- Moves enemies along computed paths.
- Fires free, non-homing projectiles that use swept collision detection against enemies.
- Applies damage, death cleanup, leak damage, and money rewards through ordered simulation systems.
- Produces read-only snapshots for tests and future UI/rendering layers.
- Runs named TypeScript scenarios with scheduled commands, compact per-tick traces, and final snapshots.

## Repository Layout

```text
.
├── src/
│   ├── game/          # Public run controller, state construction, snapshots, and shared types.
│   ├── math/          # Vector and axial hex helpers.
│   └── simulation/    # Tick orchestration, pathfinding, collision, and simulation constants.
├── tests/             # Vitest behavior tests for the simulation.
├── plans/             # Durable ExecPlans for substantial work.
├── assets/            # Reserved for future static assets.
└── *.md               # Root control documents.
```

## Build, Test, and Development Commands

Install dependencies once:

```sh
npm install
```

Run the canonical validation command:

```sh
npm run validate
```

Individual commands:

- `npm test` runs the Vitest simulation test suite.
- `npm run typecheck` runs strict TypeScript checks without emitting files.
- `npm run build` emits the package to `dist/`.
- `npm run validate` runs typecheck, tests, and build in order.

## Public API

The initial public API is intentionally small:

```ts
import { FIXED_DT, RunController } from "edhb";

const run = new RunController();
run.enqueueCommand({ type: "buildTower", tileId: "2,0" });
run.enqueueCommand({ type: "startWave" });
run.tick(FIXED_DT);

const snapshot = run.getSnapshot();
```

`RunController` owns mutable simulation state. Callers submit commands and read `RunSnapshot`; they should not mutate internal state directly.

For repeatable engine scenarios, use `runScenario`:

```ts
import { runScenario } from "edhb";

const result = runScenario({
  name: "starter tower wave",
  ticks: 601,
  commands: [
    { atTick: 0, command: { type: "buildTower", tileId: "1,0" } },
    { atTick: 1, command: { type: "startWave" } }
  ]
});

const finalStatus = result.finalSnapshot.status;
const trace = result.trace;
```

Scenario definitions run through the same public command and snapshot boundary as direct `RunController` callers.

## Development Conventions

- Keep runtime code in `src/`.
- Mirror behavior tests under `tests/`.
- Keep simulation logic independent from UI, rendering, audio, storage, and browser APIs.
- Use snapshots as the boundary for tests, replay/debug tooling, and future renderers.
- Use structured `SimulationNotice` codes for simulation feedback; translate those into human-facing UI copy only in a future interface layer.
- Update `PRODUCT.md`, `ROADMAP.md`, `DESIGN.md`, and `ARCHITECTURE.md` when changes affect their control-document scope.
- Use ExecPlans in `plans/` for complex features or significant refactors.

## Validation

The repository is healthy when:

```sh
npm run validate
```

passes without errors.

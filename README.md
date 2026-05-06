# EDHB

EDHB is a TypeScript prototype for a 2D hex tower-defense game. The repository now has two parts: a backend simulation core that owns deterministic game rules, and a small Pixi.js frontend starter that renders snapshots from that core in the browser.

The backend remains the authoritative game state. Frontend code enqueues public commands and reads snapshots; it does not mutate simulation state directly.

For substantial UI additions or refactors, use `.agents/skills/ui-mockups/SKILL.md` during planning before implementation begins. That skill uses `npm run stitch:mockups` to generate several Google Stitch-backed mockup options under the active ExecPlan folder, optionally using a local reference image, HTML/CSS file, or Stitch export bundle for style. The user should choose or combine a mockup direction before UI code is written.

## Current Capabilities

- Runs a fixed-step tower-defense simulation at `60 Hz`.
- Accepts queued commands such as `buildTower`, `upgradeTower`, `sellTower`, `setTowerTargetMode`, `setTowerTargetPriorityOrder`, and `startRun`.
- Generates deterministic square, hexagon, and spiral maps from public shape and radius settings; the default run uses a spiral map at radius `4`.
- Validates custom-authored hex maps, loads checked-in project-authored JSON maps, and can create playable runs from authored map definitions.
- Builds basic, laser, missile, and boost towers only when future spawned enemies and active enemies still have valid routes to the goal.
- Upgrades placed towers to level `5` with aggressive incremental costs, fire-rate-heavy stat growth, range growth, damage growth for attacking towers, and stronger boost auras for boost towers.
- Sells placed towers during non-terminal runs for half of their total invested cost rounded down, then frees the tile and reroutes active enemies.
- Uses axial hex-grid pathfinding with enemy rerouting after valid board changes.
- Moves enemies along computed paths.
- Spawns five enemy types: drones, fast enemies, shielded enemies, support enemies, and bosses.
- Applies innate shields plus stackable support-shield auras that protect nearby non-support enemies.
- Runs distinct tower combat: basic bullets, piercing laser beams, missile splash explosions, boost fire-rate auras, and per-tower targeting modes for attacking towers.
- Applies damage, death cleanup, leak damage, and money rewards through ordered simulation systems.
- Runs a typed twenty-wave mixed enemy sequence after one `startRun` command, with later waves advancing automatically after per-wave delays and boss waves at 5, 10, 15, and 20.
- Produces read-only snapshots with board, wave percentage, tower catalog, placed tower, tower targeting, entity, combat-effect, and render-relevant stat data for tests, scenario tooling, and the Pixi starter.
- Runs named TypeScript scenarios with scheduled commands, compact per-tick traces, and final snapshots.
- Serves a lightweight Pixi.js and `@pixi/ui` starter that renders generated map setup controls, project/session authored map catalog selection, a pre-run custom map editor, project save/delete for authored maps during local development, JSON copy/import for authored maps, the board, path, tower picker, placed tower details, tower upgrades, tower selling, a target-mode selector, ranked enemy-priority controls, towers, enemies, projectiles, combat effects, canvas HUD, and canvas controls.

## Repository Layout

```text
.
├── src/
│   ├── backend/
│   │   ├── game/          # Public run controller, map generation, content definitions, state construction, snapshots, scenarios, and shared types.
│   │   ├── math/          # Vector and axial hex helpers.
│   │   └── simulation/    # Tick orchestration, pathfinding, collision, and simulation constants.
│   ├── frontend/          # Pixi.js starter source and browser styling.
│   └── index.ts           # Public package exports for backend simulation APIs.
├── tests/             # Vitest behavior tests for the simulation.
├── plans/             # Durable ExecPlans for substantial work.
├── assets/            # Static frontend assets, including checked-in authored map JSON.
├── dev/               # Local development helpers used by tooling such as Vite.
├── scripts/           # Contributor utilities, including Stitch UI mockup generation.
├── .agents/skills/    # Repo-local agent workflows for browser review, clarification, and UI mockups.
├── index.html         # Vite entry point for the Pixi starter.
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

- `npm run dev` starts the local Vite dev server for the Pixi frontend starter.
- `npm test` runs the Vitest simulation test suite and Node-based contributor-tooling tests.
- `npm run test:unit` runs the Vitest simulation test suite.
- `npm run test:tooling` runs the Node-based contributor-tooling tests.
- `npm run typecheck` runs strict TypeScript checks without emitting files.
- `npm run build` emits the package to `dist/`.
- `npm run build:frontend` emits the browser starter bundle to `dist/frontend/`.
- `npm run validate` runs typecheck, tests, package build, and frontend build in order.
- `npm run stitch:mockups -- --plan <plan-stem> --prompt-file <prompt.md> --reference <sample-path> --variants 4 --device DESKTOP` generates Google Stitch UI mockup options for substantial UI work when Stitch credentials are configured.

Start the Pixi starter:

```sh
npm run dev
```

Open the local URL printed by Vite. The starter previews a generated map from the default spiral radius `4` settings, lets contributors choose generated settings, select project-authored or session-imported authored maps, edit an authored map with add, erase, entrance, goal, and buildability tools, save valid authored maps into `assets/authored-maps/`, delete project-authored maps, copy and import authored map JSON, starts the wave sequence from a canvas HUD button, lets contributors pause/resume and reset from canvas controls, selects tiles by clicking the board after setup is locked, chooses between basic, laser, missile, and boost towers, builds through the selected-tile HUD panels, inspects placed tower stats by clicking occupied tower tiles, upgrades selected towers through the displayed next-level cost and stat preview, sells selected towers for the displayed half-cost refund while the run is not terminal, changes attacking tower targeting modes from a canvas dropdown selector, reorders enemy-type targeting priority in a ranked list inside the canvas HUD, and renders distinct enemy bodies, support aura rings, innate shield bars, and support-bonus shield bars from snapshots.

`Save to Project` and `Delete` use a local-only Vite dev-server API. They are available when the frontend is served by `npm run dev`; static frontend builds can load committed authored map JSON but cannot write files.

## Public API

The initial public API is intentionally small:

```ts
import { FIXED_DT, RunController, createGameState, createGameStateFromAuthoredMap } from "edhb";

const run = new RunController();
run.enqueueCommand({ type: "buildTower", tileId: "-1,0" });
run.tick(FIXED_DT);
const towerId = run.getSnapshot().towers[0]?.id;
if (towerId) {
  run.enqueueCommand({ type: "setTowerTargetMode", towerId, mode: "enemyTypePriority" });
  run.tick(FIXED_DT);
  run.enqueueCommand({
    type: "setTowerTargetPriorityOrder",
    towerId,
    enemyTypePriority: ["boss", "support", "shielded", "fast", "drone"]
  });
  run.tick(FIXED_DT);
  run.enqueueCommand({ type: "upgradeTower", towerId });
  run.tick(FIXED_DT);
}
run.enqueueCommand({ type: "sellTower", tileId: "-1,0" });
run.tick(FIXED_DT);
run.enqueueCommand({ type: "startRun" });
run.tick(FIXED_DT);

const snapshot = run.getSnapshot();
const waveNumber = snapshot.wave.currentWaveNumber;
const waveProgress = snapshot.wave.progressRatio;
const basicTower = snapshot.towerCatalog.find((tower) => tower.towerType === "basic");
const mapSource = snapshot.board.mapSource;

const customRun = new RunController(createGameState({ shape: "hexagon", radius: 3 }));
const authoredRun = new RunController(
  createGameStateFromAuthoredMap({
    id: "custom-line",
    label: "Custom Line",
    entrance: { q: -2, r: 0 },
    goal: { q: 2, r: 0 },
    tiles: [
      { q: -2, r: 0 },
      { q: -1, r: 0 },
      { q: 0, r: 0 },
      { q: 1, r: 0 },
      { q: 2, r: 0 }
    ]
  })
);
```

`RunController` owns mutable simulation state. Callers submit commands and read `RunSnapshot`; they should not mutate internal state directly. The default constructor uses generated map settings `{ shape: "spiral", radius: 4 }`. Use `createGameState` with public `MapGenerationSettings` when a run should start from a different generated map. Use `createGameStateFromAuthoredMap` with an `AuthoredMapDefinition` when a run should start from a custom authored tile layout. Authored maps currently support present walkable tiles, missing wall tiles, one entrance, one goal, optional non-buildable present tiles, and 5 through 250 total tiles.

For repeatable engine scenarios, use `runScenario`:

```ts
import { runScenario } from "edhb";

const result = runScenario({
  name: "basic tower wave",
  ticks: 601,
  commands: [
    { atTick: 0, command: { type: "buildTower", tileId: "1,0", towerType: "basic" } },
    { atTick: 1, command: { type: "startRun" } }
  ]
});

const finalStatus = result.finalSnapshot.status;
const trace = result.trace;
```

Scenario definitions run through the same public command and snapshot boundary as direct `RunController` callers.

## Development Conventions

- Keep authoritative simulation code in `src/backend/`.
- Keep browser-only Pixi starter code in `src/frontend/`.
- Mirror behavior tests under `tests/`.
- Follow `CODESTYLE.md` for formatting, file size, naming, comments, and code-file documentation standards.
- Use `ARCHITECTURE.md` for backend/frontend boundaries, snapshot flow, and extension rules.
- Update `PRODUCT.md`, `ROADMAP.md`, `DESIGN.md`, `ARCHITECTURE.md`, and `CODESTYLE.md` when changes affect their control-document scope.
- Use ExecPlans in `plans/` for complex features or significant refactors.
- Use the local `ui-mockups` skill before substantial UI additions, UI refactors, major responsive/layout changes, or design-direction choices. Save options under `plans/<plan-stem>/mockups/`, present them to the user, and record the selected direction before implementation.
- Use the local `agent-browser` skill for browser screenshots and videos when UI work, rendered documentation, or frontend-visible snapshot changes need visual validation, then use `review-ui-screenshots` for the deliberate screenshot inspection pass.

## Validation

The repository is healthy when:

```sh
npm run validate
```

passes without errors.

Frontend-visible changes also need a browser smoke pass. Start `npm run dev`, use `agent-browser` to capture desktop, narrow desktop or tablet, and mobile screenshots, then use `review-ui-screenshots` to inspect the artifacts section by section. Record videos for multi-step visible workflows when an ExecPlan covers the work.

To generate pre-implementation UI mockup options, set `STITCH_API_KEY` or the OAuth variables documented in `.env.example`, then run:

```sh
npm run stitch:mockups -- --plan <plan-stem> --prompt-file <prompt.md> --reference <sample-path> --variants 4 --device DESKTOP
```

The command writes mockup artifacts under `plans/<plan-stem>/mockups/`. If credentials are unavailable, do not invent mockup artifacts; record that live generation was skipped and continue with the normal planning and validation gates.

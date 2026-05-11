# EDHB

EDHB is a TypeScript prototype for a 2D hex tower-defense game. The repository now has two parts: a backend simulation core that owns deterministic game rules, and a browser frontend that renders the battlefield with Pixi.js while presenting commands in a responsive DOM shell.

The backend remains the authoritative game state. Frontend code enqueues public commands and reads snapshots; it does not mutate simulation state directly.

For substantial UI additions or refactors, use `.agents/skills/ui-mockups/SKILL.md` during planning before implementation begins. That skill uses `npm run stitch:mockups` to generate several Google Stitch-backed mockup options under the active ExecPlan folder, optionally using a local reference image, HTML/CSS file, or Stitch export bundle for style. The user should choose or combine a mockup direction before UI code is written.

## Current Capabilities

- Runs a fixed-step tower-defense simulation at `60 Hz`.
- Accepts queued commands such as `buildTower`, `upgradeTower`, `sellTower`, `setTowerTargetMode`, and `startRun`.
- Generates deterministic square, hexagon, and spiral maps from public shape and radius settings; the default run uses a spiral map at radius `4`.
- Validates custom-authored hex maps, loads checked-in project-authored JSON maps, and can create playable runs from authored map definitions.
- Defines twenty checked-in Campaign levels with separate authored map files, local browser unlock progress, browser editor entry points for all level maps, and per-level twenty-wave sequences that do not change normal New Game content.
- Builds basic, laser, missile, and boost towers only when future spawned enemies and active enemies still have valid routes to the goal.
- Upgrades placed towers to level `5` with aggressive incremental costs, fire-rate-heavy stat growth, range growth, damage growth for attacking towers, and stronger boost auras for boost towers.
- Sells placed towers during non-terminal runs for half of their total invested cost rounded down, then frees the tile and reroutes active enemies.
- Uses axial hex-grid pathfinding with enemy rerouting after valid board changes.
- Moves enemies along computed paths.
- Spawns five enemy types: drones, fast enemies, shielded enemies, support enemies, and bosses.
- Applies innate shields plus stackable support-shield auras that protect nearby non-support enemies and fully absorb one shielded hit before later unshielded hits can reach health.
- Runs distinct tower combat: basic bullets, board-wide piercing laser beams that stop at the board edge, missile splash explosions, boost fire-rate auras, enemy death and shield-break effects, and per-tower targeting modes for attacking towers.
- Applies damage, death cleanup, leak damage, and money rewards through ordered simulation systems.
- Runs a typed twenty-wave mixed enemy sequence after one `startRun` command, with tripled enemy spacing inside waves, wave-number-scaled enemy durability, later waves advancing automatically after per-wave delays, and boss waves at 5, 10, 15, and 20.
- Produces read-only snapshots with board, wave percentage, tower catalog, placed tower, tower targeting, entity, combat-effect, and render-relevant stat data for tests, scenario tooling, and the browser frontend.
- Runs named TypeScript scenarios with scheduled commands, compact per-tick traces, and final snapshots.
- Serves a lightweight hybrid frontend branded as HexagonsBestagons that renders the top-down board, path, finite non-laser tower ranges, tower build previews, towers, enemies, projectiles, board-clipped laser beams, missile explosion neon spark particles, enemy death neon spark particles, shield-break neon spark particles, and combat effects in Pixi.js, while a centered DOM setup hub handles first-screen start, Campaign level select, Campaign map editing, generated map setup with a live map preview, project/session authored map selection, the pre-run custom map editor, project save/delete during local development, local-dev Campaign map save, and JSON copy/import. After start, DOM command panels handle pause/reset controls, `0.5x`/`1x`/`2x`/`4x` speed controls, a sound mute toggle, win/loss overlay navigation, tower picking with level-one tower drawings, selected-tile and selected-tower details, build/upgrade/sell actions, target-mode selection, campaign level status when applicable, wave status, resources, gameplay sidebar tabs, and responsive mobile navigation. Combat audio uses generated local sounds for Basic shots and impacts, Laser shots, Missile launches, and Missile explosions.

## Repository Layout

```text
.
├── src/
│   ├── backend/
│   │   ├── game/          # Public run controller, map generation, content definitions, state construction, snapshots, scenarios, and shared types.
│   │   ├── math/          # Vector and axial hex helpers.
│   │   └── simulation/    # Tick orchestration, pathfinding, collision, and simulation constants.
│   ├── frontend/          # Pixi battlefield, DOM command shell, browser state, and styling.
│   └── index.ts           # Public package exports for backend simulation APIs.
├── tests/             # Vitest behavior/tooling tests plus Playwright frontend workflows.
├── plans/             # Durable ExecPlans for substantial work.
├── assets/            # Static frontend assets, including checked-in authored and campaign map JSON.
├── dev/               # Local development helpers used by tooling such as Vite.
├── scripts/           # Contributor utilities, including Stitch UI mockup generation.
├── .agents/skills/    # Repo-local agent workflows for browser review, clarification, ExecPlan pressure-testing, and UI mockups.
├── index.html         # Vite entry point for the browser frontend.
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

- `npm run dev` starts the local Vite dev server for the browser frontend.
- `npm run dev:e2e` starts the Vite frontend on the fixed Playwright port.
- `npm test` runs the Vitest simulation test suite and Node-based contributor-tooling tests.
- `npm run test:unit` runs the Vitest simulation test suite.
- `npm run test:e2e` runs Playwright Chromium workflow tests against the browser frontend.
- `npm run test:tooling` runs the Node-based contributor-tooling tests.
- `npm run coverage` runs Vitest with V8 coverage over `src/**/*.ts` and writes terminal, HTML, and lcov reports under `coverage/`.
- `npm run coverage:check` runs coverage and verifies that `src/frontend/**`, `src/backend/**`, and aggregate `src/**` each meet the 90% line, function, and branch gates.
- `npm run typecheck` runs strict TypeScript checks without emitting files.
- `npm run build` emits the package to `dist/`.
- `npm run build:frontend` emits the browser frontend bundle to `dist/frontend/`.
- `npm run validate` runs typecheck, tests, Playwright E2E workflows, package build, and frontend build in order.
- `npm run stitch:mockups -- --plan <plan-stem> --prompt-file <prompt.md> --reference <sample-path> --variants 4 --device DESKTOP` generates Google Stitch UI mockup options for substantial UI work when Stitch credentials are configured.

Start the browser frontend:

```sh
npm run dev
```

Open the local URL printed by Vite. The frontend opens on a centered main-menu setup hub over the generated default spiral radius `4` preview. Contributors can start immediately, click `Campaign` to choose from twenty level cards with Level 1 unlocked by default and later levels gated by localStorage progress, open any Campaign level map in the editor, open generated settings with a same-sized live map preview beside the controls on desktop, select project-authored or session-imported authored maps, edit an authored map with add, erase, entrance, goal, and buildability tools, save valid authored maps into `assets/authored-maps/`, save Campaign editor drafts back to the matching `assets/campaign-levels/level-NN.json` file during local development, delete project-authored maps, and copy or import authored map JSON before the first start. `Start Game` locks the selected generated or authored setup and starts the default wave sequence. Starting an unlocked campaign level creates a campaign run from that level's checked-in map and per-level wave sequence, then displays the current level in the gameplay status readout. During gameplay, contributors can pause/resume from the top controls, switch browser playback speed between `0.5x`, `1x`, `2x`, and `4x`, mute or unmute generated combat audio, reset back to the setup hub, select tiles by clicking the Pixi board, choose between basic, laser, missile, boost, and wall towers from level-one tower drawings, preview the selected tower body and range on open buildable tiles, use desktop sidebar tabs or mobile bottom tabs to switch build, target, and intel panels, build through the selected-tile command panel, inspect placed tower stats by clicking occupied tower tiles, upgrade selected towers through the displayed next-level cost and stat preview, sell selected towers for the displayed half-cost refund while the run is not terminal, change attacking tower targeting modes from DOM target controls, display tower distances and speeds in board-relative units where one hex diameter equals `10`, and render distinct enemy bodies, support aura rings, innate shield bars, and support-bonus shield bars from snapshots. When a run ends, a centered overlay offers replay and menu navigation; Campaign wins can continue directly to the next unlocked level or return to level select.

`Save to Project`, `Delete`, and `Save Campaign` use local-only Vite dev-server APIs. They are available when the frontend is served by `npm run dev`; static frontend builds can load committed authored and Campaign map JSON but cannot write files.

Campaign progress uses browser localStorage only. It is useful for local prototype progression, but it is not an account system, cloud save, or production save-slot model.

## Public API

The initial public API is intentionally small:

```ts
import { FIXED_DT, RunController, createGameState, createGameStateFromAuthoredMap } from "edhb";

const run = new RunController();
run.enqueueCommand({ type: "buildTower", tileId: "-1,0" });
run.tick(FIXED_DT);
const towerId = run.getSnapshot().towers[0]?.id;
if (towerId) {
  run.enqueueCommand({ type: "setTowerTargetMode", towerId, mode: "weakest" });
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

`RunController` owns mutable simulation state. Callers submit commands and read `RunSnapshot`; they should not mutate internal state directly. The default constructor uses generated map settings `{ shape: "spiral", radius: 4 }`. Use `createGameState` with public `MapGenerationSettings` when a run should start from a different generated map. Use `createGameStateFromAuthoredMap` with an `AuthoredMapDefinition` when a run should start from a custom authored tile layout. Use `createGameStateFromCampaignLevel` with a compiled campaign level definition and its matching authored map when a run should use campaign metadata and per-level waves. Authored maps currently support present walkable tiles, missing wall tiles, one entrance, one goal, optional non-buildable present tiles, and 5 through 250 total tiles.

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
- Keep browser-only Pixi battlefield, DOM command shell, and frontend state code in `src/frontend/`.
- Mirror behavior tests under `tests/`.
- Use Playwright tests under `tests/e2e/` for browser workflows that must click real DOM controls or Pixi canvas tiles.
- Use `npm run coverage` at the start and end of code-changing ExecPlans to compare Vitest coverage for TypeScript source. Use `npm run coverage:check` before completion when the plan needs to prove the 90% frontend/backend/source line, function, and branch gates.
- Follow `CODESTYLE.md` for formatting, file size, naming, comments, and code-file documentation standards.
- Use `ARCHITECTURE.md` for backend/frontend boundaries, snapshot flow, and extension rules.
- Update `PRODUCT.md`, `ROADMAP.md`, `DESIGN.md`, `ARCHITECTURE.md`, and `CODESTYLE.md` when changes affect their control-document scope.
- Use ExecPlans in `plans/` for complex features or significant refactors.
- Use the local `grill-me` skill while creating, revising, or materially expanding ExecPlans so milestone scope, validation, durable-doc updates, and risks are challenged before approval.
- Use the local `ui-mockups` skill before substantial UI additions, UI refactors, major responsive/layout changes, or design-direction choices. Save options under `plans/<plan-stem>/mockups/`, present them to the user, and record the selected direction before implementation.
- Use the local `agent-browser` skill for browser screenshots when UI work, rendered documentation, or frontend-visible snapshot changes need visual validation, then use `review-ui-screenshots` for the deliberate screenshot inspection pass.

## Validation

The repository is healthy when:

```sh
npm run validate
```

passes without errors.

For code-changing ExecPlans, also run:

```sh
npm run coverage
```

Record the before/after line, function, branch, and statement percentages in the plan. A significant unexplained drop means the plan needs more tests before it is complete. When an ExecPlan is coverage-sensitive, run `npm run coverage:check` and expect all grouped gates to pass at 90% or higher.

Frontend-visible changes also need a browser smoke pass. Start `npm run dev`, use `agent-browser` to capture desktop, narrow desktop or tablet, and mobile screenshots, then use `review-ui-screenshots` to inspect the artifacts section by section.

The Playwright frontend tests use a read-only `?edhbTest=1` bridge to inspect snapshots and translate canvas tile ids to click coordinates. Tests must still perform actions through visible DOM buttons and canvas clicks, not by mutating the bridge.

To generate pre-implementation UI mockup options, set `STITCH_API_KEY` or the OAuth variables documented in `.env.example`. If the values live in an untracked repo-root `.env` file, load them into the current shell first:

```sh
set -a
. ./.env
set +a
```

Then run:

```sh
npm run stitch:mockups -- --plan <plan-stem> --prompt-file <prompt.md> --reference <sample-path> --variants 4 --device DESKTOP
```

The command writes mockup artifacts under `plans/<plan-stem>/mockups/`, including `index.html` for browser preview and `index.md` for text review. Its terminal output includes a clickable preview link. When run from WSL, the link uses `file://wsl.localhost/<distro>/...` so Windows 11 browsers can open the generated page. If credentials are unavailable, do not invent mockup artifacts; record that live generation was skipped and continue with the normal planning and validation gates.

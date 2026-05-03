# Add Wave Content Library and Auto-Advancing Run

This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds.

This plan follows `PLANS.md` in the repository root. It is saved at `plans/05-wave-content-library.md`, using the next available two-digit prefix after the existing plans.

## Purpose / Big Picture

EDHB currently has one deterministic wave. That is enough to prove movement and combat, but it does not let contributors test a longer tower-defense run or tune a sequence of escalating encounters. After this change, EDHB will have a typed wave content library with twenty authored waves. A player or scenario starts the run once with a `startRun` command, the first wave begins immediately, and later waves advance automatically after short per-wave delays when the previous wave has finished and no enemies remain.

The visible result is a longer default run. In the browser starter, the Wave button becomes a Start Run button and the readout shows current wave progress. In tests and scenarios, callers inspect `RunSnapshot.wave` to see which wave is active, how many waves exist, how many enemies remain in the current wave, and how long until the next wave or next spawn.

## Progress

- [x] (2026-05-03 03:58Z) Confirmed the working tree was clean on `master`, created branch `codex/wave-content-library`, read `PLANS.md`, inspected the current single-wave state in `src/backend/game/content.ts`, `src/backend/game/types.ts`, `src/backend/game/createDefaultGameState.ts`, `src/backend/simulation/Simulation.ts`, and the Pixi starter.
- [x] (2026-05-03 03:58Z) Created this ExecPlan with the agreed scope: typed TypeScript wave content, no spawn groups, twenty default waves, at least ten enemies per wave, `startRun`, automatic later-wave advancement, full wave debug snapshot detail, and a focused wave simulation module.
- [x] (2026-05-03 04:07Z) Added typed twenty-wave content, sequence-aware wave state, `RunSnapshot.wave`, and the renamed `startRun` command/`runAlreadyStarted` notice.
- [x] (2026-05-03 04:07Z) Added `src/backend/simulation/waves.ts` and refactored `Simulation.ts` so wave start, spawning, auto-advance, and terminal win checks use the focused wave module.
- [x] (2026-05-03 04:07Z) Updated the Pixi starter button/readout and updated `README.md`, `PRODUCT.md`, `ROADMAP.md`, and `ARCHITECTURE.md` for the new wave behavior and command name.
- [x] (2026-05-03 04:07Z) Added and updated behavior tests and scenario coverage; `npm test` passed with 26 tests.
- [x] (2026-05-03 04:07Z) Ran `npm run validate`; typecheck, 26 Vitest tests, package build, and frontend build passed.
- [x] (2026-05-03 04:09Z) Started the Vite dev server at `http://127.0.0.1:5173/` and confirmed it returned HTTP 200, then stopped the server.
- [x] (2026-05-03 04:10Z) Committed `Add wave content library`, pushed branch `codex/wave-content-library` with the HTTPS remote fallback after SSH push failed, and opened draft PR #16.

## Surprises & Discoveries

- Observation: `exactOptionalPropertyTypes` requires optional notice fields to be omitted instead of assigned `undefined`.
  Evidence: `npm run typecheck` initially rejected `{ commandId: string | undefined }` for `SimulationNotice`; the fix mirrors the existing `pushNotice` pattern by setting `commandId` only when it is defined.

- Observation: The wave-delay test needed a small epsilon buffer around a 3.0 second boundary.
  Evidence: `npm test` kept the wave in `waiting` after `2.9` plus `0.1` seconds because floating-point subtraction left a tiny positive timer; changing the final tick to `0.11` made the test assert behavior after the threshold rather than at an exact float boundary.

## Decision Log

- Decision: Store wave content as typed TypeScript records in `src/backend/game/content.ts`.
  Rationale: EDHB already stores board, tower, enemy, player, and wave numbers there. Keeping v1 wave content in TypeScript avoids adding JSON loading, schema validation, or build-time content discovery before the product needs it.
  Date/Author: 2026-05-03 / Codex

- Decision: Do not include spawn groups in this pass.
  Rationale: The default content will still use only drone enemies. A group abstraction would not be exercised meaningfully until future enemy-type work, so this plan keeps each wave to one enemy type, count, spawn interval, and start delay.
  Date/Author: 2026-05-03 / User and Codex

- Decision: Define twenty default waves, each with at least ten enemies.
  Rationale: A longer sequence makes the default run feel like a real tower-defense progression and tests automatic wave advancement over repeated waves.
  Date/Author: 2026-05-03 / User

- Decision: Rename the public start command from `startWave` to `startRun`.
  Rationale: The command now starts the whole authored run sequence. Later waves advance automatically, so `startWave` would describe the old single-wave behavior.
  Date/Author: 2026-05-03 / User and Codex

- Decision: Keep the first start manual and auto-advance later waves.
  Rationale: Manual first start preserves setup time for tower placement. Automatic later-wave advancement removes repetitive clicks and proves the wave sequence is authored content rather than twenty separate commands.
  Date/Author: 2026-05-03 / User and Codex

- Decision: Expose full wave debug detail through `RunSnapshot.wave`.
  Rationale: Tests, scenario replay, and the Pixi starter need enough public data to show progress without importing mutable simulation state or content internals.
  Date/Author: 2026-05-03 / User and Codex

- Decision: Add a focused wave simulation module instead of putting all new logic in `Simulation.ts`.
  Rationale: `Simulation.ts` should remain the ordered tick orchestrator. Wave scheduling has enough state transition detail to deserve a small helper module, similar to pathing and collision helpers, while still mutating only `GameState`.
  Date/Author: 2026-05-03 / User and Codex

## Outcomes & Retrospective

Implementation, validation, and publishing are complete. EDHB now has twenty typed default waves, a `startRun` command, automatic later-wave advancement, a focused `src/backend/simulation/waves.ts` helper, public `RunSnapshot.wave` debug fields, Pixi starter wave readouts, and updated root docs. `npm run validate` passed with 26 Vitest tests, package build, and frontend build. Draft PR #16 is open at `https://github.com/xklob/EDHB/pull/16`. Remaining follow-up work belongs to future issues: enemy diversity, tower diversity, balancing, and external content-file authoring.

## Context and Orientation

EDHB is a TypeScript prototype for a 2D hex tower-defense game. The backend simulation is authoritative, meaning gameplay state changes only inside backend systems. External callers enqueue public commands, advance the run through `RunController.tick`, and inspect copy-safe `RunSnapshot` objects. The Pixi starter in `src/frontend/main.ts` creates a `RunController`, sends commands from buttons and canvas clicks, and redraws from snapshots.

Today the wave model is single-wave. `src/backend/game/content.ts` defines one `wave` object with one enemy type, count, and spawn interval. `src/backend/game/types.ts` defines `WaveState` with `totalEnemies`, `remainingEnemies`, `spawnInterval`, and `spawnTimer`. `src/backend/game/createDefaultGameState.ts` copies that single wave into initial state. `src/backend/simulation/Simulation.ts` handles `startWave`, decrements one spawn timer, spawns enemies, marks the one wave complete, and sets the run to `won` when that wave is complete and active enemies are gone.

For this plan, "wave content library" means an authored list of wave definitions in TypeScript. A "wave" is one batch of enemies with an id, label, enemy type, enemy count, spawn interval, and a start delay. A "start delay" is the number of seconds to wait before that wave begins spawning after it becomes eligible. Wave 1 has delay 0 so it starts immediately after `startRun`; later waves have short positive delays so the frontend can show a countdown. A "snapshot" is the read-only data returned by `RunController.getSnapshot()`.

`PRODUCT.md` is in scope because current user-visible behavior changes from one wave to a twenty-wave run. `ROADMAP.md` is in scope because the near-term priority for wave shapes becomes partially implemented. `ARCHITECTURE.md` is in scope because a new wave scheduling module and snapshot surface are added. `README.md` is in scope because the public command example changes from `startWave` to `startRun`. `DESIGN.md` is not expected to change because this work adds small readout fields but does not establish durable visual language.

## Plan of Work

First, change the data model. In `src/backend/game/content.ts`, replace the single `wave` definition with `waves`, an array of twenty `WaveDefinition` objects. Each definition should include `id`, `label`, `enemyType`, `enemyCount`, `spawnInterval`, and `startDelay`. For this pass all waves may use `enemyType: "drone"`, but every `enemyCount` must be at least 10. Export the `WaveId` type and the `WaveDefinition` interface.

Next, update shared state and snapshot types in `src/backend/game/types.ts`. Replace `WaveState` with a sequence-aware state that can represent idle, waiting, spawning, and complete states. Include current wave index, remaining enemies in the current wave, next spawn timer, and next wave timer. Add `WaveSnapshot` and add a `wave` field to `RunSnapshot` with current wave id and label when available, current wave index, one-based current wave number, total waves, status, remaining enemies, next spawn countdown, and next wave countdown. Rename the command type from `startWave` to `startRun`, and rename the notice code from `waveAlreadyActive` to `runAlreadyStarted`.

Then update initial state construction in `src/backend/game/createDefaultGameState.ts`. The default state should copy wave totals from `DEFAULT_GAME_CONTENT.waves`, start with status `ready`, and have an idle wave sequence with no active current wave.

After the types are in place, add `src/backend/simulation/waves.ts`. This module should export small functions used by `Simulation.ts`: one function to apply a `startRun` command, one function to advance wave timers and spawn enemies for the current tick, and helper functions to report whether all waves are complete. The module may create enemies by reading wave and enemy definitions, board entrance, current path, and the state's deterministic entity id helper. It must not introduce an event bus or a separate state owner.

Then refactor `src/backend/simulation/Simulation.ts`. It should dispatch `startRun`, delegate wave spawning to the new wave module, remove direct references to the old single-wave content, and update terminal status so `won` means all twenty waves are complete and no active enemies remain. Loss still takes precedence if player health reaches zero.

Next, update public callers and tests. Replace every scenario and test command using `startWave` with `startRun`. Add tests proving first-wave start, automatic later-wave start after delay, no premature win after wave 1, final win after all waves clear, repeated-start rejection, and wave snapshot debug fields. Scenario replay should include multi-wave deterministic coverage.

Then update the Pixi starter. In `index.html`, change the Wave button label to Start Run and add readout fields for wave progress and countdowns. In `src/frontend/main.ts`, send `startRun`, update notice text for `runAlreadyStarted`, disable the start button once the run is no longer ready, and populate the new wave readout fields from `RunSnapshot.wave`. Keep rendering snapshot-driven and do not import mutable backend state into frontend code.

Finally, update `README.md`, `PRODUCT.md`, `ROADMAP.md`, and `ARCHITECTURE.md` so the durable docs match the implemented behavior. Run validation, update this ExecPlan's evidence sections, commit the full scope, push the feature branch, and open a draft PR.

## Concrete Steps

Work from the repository root:

    cd /home/caleb/EDHB

Use repository-local npm commands. During implementation, focused checks may be run:

    npm run typecheck
    npm test

Before completion, run the canonical validation command:

    npm run validate

Expected validation shape:

    npm run typecheck
    npm test
    npm run build
    npm run build:frontend

Each command should complete without errors. The Vitest output should show all behavior tests passing.

For a browser smoke check, run:

    npm run dev

Open the Vite URL. The Start Run button should begin wave 1, disable after the run starts, show wave progress in the readout, and the run should continue into later waves without additional clicks.

For publishing, inspect scope with:

    git status --short
    git diff --stat

Then commit, push `codex/wave-content-library`, and open a draft PR against `master` with a body that explains what changed, why, and how it was validated.

## Validation and Acceptance

Acceptance is reached when a public `RunController` run can start with `startRun`, spawn wave 1 immediately, automatically continue through twenty authored waves, and reach `won` only after the final wave has completed and all active enemies are gone. Repeating `startRun` after the run starts should emit a structured `runAlreadyStarted` notice.

Tests should prove the behavior through public commands and snapshots. The new or updated tests should include: `startRun` replaces `startWave`; `RunSnapshot.wave.totalWaves` is 20; each default wave has at least 10 enemies; `RunSnapshot.wave` exposes current wave identity and countdowns; wave 2 starts automatically after wave 1 clears and its delay expires; the run remains `running` or `waiting` between waves instead of `won`; and a full deterministic scenario can finish the sequence.

Documentation acceptance: `README.md` examples must use `startRun`; `PRODUCT.md` must say current EDHB has a twenty-wave typed wave library; `ROADMAP.md` must no longer describe basic wave content as entirely future work; `ARCHITECTURE.md` must include the new wave module and sequence-aware snapshot boundary.

Full validation acceptance: from `/home/caleb/EDHB`, `npm run validate` exits successfully.

Final validation result from 2026-05-03:

    npm run validate
    npm run typecheck
    npm test
    Test Files  2 passed (2)
    Tests  26 passed (26)
    npm run build
    npm run build:frontend
    vite v8.0.10 building client environment for production...
    722 modules transformed.
    built in 215ms

Frontend smoke check from 2026-05-03:

    npm run dev -- --port 5173
    Local:   http://127.0.0.1:5173/
    curl -I http://127.0.0.1:5173/
    HTTP/1.1 200 OK

## Idempotence and Recovery

The implementation is additive and refactoring-oriented. Running tests and builds repeatedly is safe. If type errors appear after changing `GameCommand` or `RunSnapshot`, search for stale `startWave`, `waveAlreadyActive`, and old `state.wave.totalEnemies` usages. If a wave test times out or takes too many ticks, use a custom initial state in that test with small wave counts or faster enemies, while keeping default content at twenty waves with at least ten enemies each.

No destructive migration is involved. If a branch push fails due to authentication or transport, check `gh auth status` and retry with the HTTPS remote configured by GitHub CLI.

## Artifacts and Notes

The initial issue context is GitHub issue #10, which asks for additional waves and a wave-library content system so wave counts and compositions are easier to adjust. The user refined scope to exclude spawn groups for now and require twenty default waves with at least ten enemies each.

The current single-wave references that should disappear or be renamed include:

    DEFAULT_GAME_CONTENT.wave
    StartWaveCommand
    command type "startWave"
    SimulationNoticeCode "waveAlreadyActive"
    WaveState.totalEnemies
    WaveState.remainingEnemies
    WaveState.spawnInterval

## Interfaces and Dependencies

No new npm dependencies are required.

At the end of the implementation, `src/backend/game/content.ts` should expose typed wave content:

    export type WaveId = string;

    export interface WaveDefinition {
      id: WaveId;
      label: string;
      enemyType: EnemyTypeId;
      enemyCount: number;
      spawnInterval: number;
      startDelay: number;
    }

    export const DEFAULT_GAME_CONTENT = {
      waves: [...]
    }

`src/backend/game/types.ts` should expose a public start command:

    export interface StartRunCommand {
      type: "startRun";
      commandId?: string;
    }

`RunSnapshot` should include:

    wave: WaveSnapshot;

`WaveSnapshot` should include enough debug detail for tests and frontend readouts:

    status
    currentWaveId
    currentWaveLabel
    currentWaveIndex
    currentWaveNumber
    totalWaves
    remainingEnemies
    nextSpawnIn
    nextWaveIn

`src/backend/simulation/waves.ts` should be a pure helper module over mutable `GameState`. It should not store independent scheduler state outside `GameState`.

Revision note: Created the initial plan before implementation so the agreed product behavior, architecture decisions, affected files, validation path, and PR workflow are recorded while work proceeds.

Revision note: Updated progress, discoveries, outcomes, and validation evidence after implementing the wave content library, frontend readout, behavior tests, docs, and full validation.

Revision note: Updated progress and outcomes after committing, pushing with the HTTPS fallback, and opening draft PR #16.

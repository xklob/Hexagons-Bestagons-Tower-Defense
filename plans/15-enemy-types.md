# Add Enemy Types and Stacking Support Shields

This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds.

This plan follows `PLANS.md` in the repository root. It is saved at `plans/15-enemy-types.md`, using the next available two-digit prefix after `plans/14-constant-ownership-audit.md`.

## Purpose / Big Picture

EDHB currently has four tower roles and a twenty-wave run, but every spawned enemy is still the same basic `drone`. After this change, contributors and browser users can see a run with fast enemies, shielded enemies, support enemies, and milestone boss waves. The important new gameplay behavior is that support enemies project stackable shields onto nearby non-support enemies, creating mixed-wave pressure without moving support logic into the Pixi frontend.

A user can see the feature working by starting the Pixi starter, watching waves spawn visibly different enemy types, and seeing separate health, innate-shield, and support-shield bars. Boss waves appear on waves 5, 10, 15, and 20, with 3, 5, 7, and 10 bosses respectively. A contributor can prove the behavior through `RunController` tests that spawn each enemy type, apply shielded damage, and validate stackable support auras deterministically.

## Progress

- [x] (2026-05-06T00:00Z) Inspected GitHub issue #11, the current content/wave/simulation/snapshot/frontend surfaces, root control documents, and the local browser workflow.
- [x] (2026-05-06T00:00Z) Recorded the implementation decisions from planning: public type ids are `drone`, `fast`, `shielded`, `support`, and `boss`; support shields stack; `fast` enemies do receive support shields; support enemies do not shield support enemies; boss waves use 3, 5, 7, and 10 bosses on waves 5, 10, 15, and 20.
- [x] (2026-05-06T00:04Z) Captured baseline screenshots and video from the unchanged frontend before editing browser-visible code: `before-implementation-1.png`, `before-implementation-2.png`, `before-implementation-3.png`, and `before-implementation-1.webm`.
- [x] (2026-05-06T00:16Z) Implemented backend enemy content, shield state, mixed wave groups, support shield systems, snapshots, and focused behavior tests.
- [x] (2026-05-06T00:20Z) Implemented frontend enemy visual differentiation, support aura rings, and separate shield bars.
- [x] (2026-05-06T00:22Z) Updated `README.md`, `PRODUCT.md`, `ROADMAP.md`, and `ARCHITECTURE.md` to match current behavior and future direction.
- [x] (2026-05-06T00:24Z) Ran `npm run validate`; typecheck, 72 Vitest tests, package build, and frontend build passed.
- [x] (2026-05-06T00:30Z) Captured after screenshots and video, compared them against baseline, and recaptured mobile from a clean reload to avoid a clipped failed-build notice from the manual setup sequence.
- [x] (2026-05-06T00:31Z) Ran the code-file line-count review. No changed hand-written non-test file exceeded 600 lines or needed an immediate split recommendation.

## Surprises & Discoveries

- Observation: The feature is larger than a stat-content pass because support shields are true spatial auras with stackable source-linked state.
  Evidence: The planning decision requires support stacks to disappear when the granting support dies and to respond to range, which means a target enemy must remember which support enemy granted each bonus shield stack.

- Observation: Manual browser setup for after screenshots can leave a long rejected-build notice on screen.
  Evidence: The desktop after screenshots include a readable `Build rejected: path would be blocked. (0,3)` notice from a deliberate tower-placement attempt. The first mobile after capture clipped that long notice, so it was recaptured from a clean reload.

## Decision Log

- Decision: Use public enemy type ids `drone`, `fast`, `shielded`, `support`, and `boss`.
  Rationale: These names are plain, short, and close to the issue language while keeping `shielded` explicit for the separate shield-bar behavior.
  Date/Author: 2026-05-06 / Codex and user.

- Decision: Support enemies apply true spatial aura shields, not per-second recharge.
  Rationale: The user revised away from shield-per-second recharge but still wanted shields to disappear when support units die. A source-linked aura stack captures that requirement without treating shields as independent permanent bonuses.
  Date/Author: 2026-05-06 / Codex and user.

- Decision: Support shields apply to `drone`, `fast`, `shielded`, and `boss`, but not to `support`.
  Rationale: The user revised the earlier exclusion so fast enemies should receive shields. Support enemies shielding other support enemies would make support clusters harder to understand and was not requested.
  Date/Author: 2026-05-06 / Codex and user.

- Decision: Each support-target pair grants one shield stack that can be depleted but not recharged.
  Rationale: This preserves the user's instant bonus shield rule and avoids invisible regeneration. Multiple support enemies still stack because each support source contributes its own stack.
  Date/Author: 2026-05-06 / Codex and user.

- Decision: Boss waves use exactly 3 bosses on wave 5, 5 on wave 10, 7 on wave 15, and 10 on wave 20.
  Rationale: The user explicitly set these counts after choosing a spiky challenge profile.
  Date/Author: 2026-05-06 / User.

## Outcomes & Retrospective

Implemented and validated. EDHB now has five enemy types, mixed spawn-group waves, milestone boss waves, innate shields, stackable source-linked support shield auras, shield-aware damage, snapshot shield fields, and Pixi rendering for enemy roles, shield bars, and support aura rings. `npm run validate` passed with 72 Vitest tests across 5 files. Browser evidence was captured before and after implementation across desktop and mobile-sized viewports, with after screenshots showing shielded and boss enemies plus the new stacked bar rendering.

The code-file line-count review found no over-limit changed non-test files. `src/backend/game/types.ts` is now 511 lines and `src/frontend/boardRenderer.ts` is now 439 lines, both under the 600-line guideline. `src/frontend/hudRenderer.ts` remains the largest non-test file at 586 lines but was not changed in this plan.

## Context and Orientation

EDHB is a TypeScript prototype for a 2D hex tower-defense game. The backend simulation is authoritative: callers enqueue commands through `RunController`, the ordered simulation mutates `GameState`, and callers or the Pixi frontend read immutable `RunSnapshot` values. The frontend must not own gameplay rules or duplicate gameplay constants that the backend can expose through snapshots.

Current default content lives in `src/backend/game/content.ts`. It defines board/player content, tower content, one `drone` enemy definition, and twenty wave definitions that currently all point at a single `enemyType`. Runtime state and public snapshot shapes live in `src/backend/game/types.ts`. Wave start, waiting, spawning, and auto-advance logic lives in `src/backend/simulation/waves.ts`. Tower firing, projectile collision, damage, rewards, and cleanup live in `src/backend/simulation/combat.ts`. The Pixi board renderer in `src/frontend/boardRenderer.ts` currently draws all enemies with the same threat-colored circle and health bar.

For this plan, an "innate shield" is shield health that belongs to the enemy type itself. A `shielded` enemy and a `boss` can spawn with innate shield. A "support shield" is a stackable bonus shield granted by one `support` enemy to one nearby eligible target enemy. A "support shield stack" stores the granting support enemy id, remaining shield HP, and maximum shield HP. It is active only while that support enemy is active and the target is inside the support radius. If the target leaves range, the remaining stack is inactive instead of deleted. If the target later re-enters range while the support is still active, the remaining stack is active again. If the support dies or leaks, its stacks are removed from surviving targets after that tick's damage, rewards, and cleanup finish. Damage consumes active support shield first, then innate shield, then health.

`PLANS.md` requires this plan to be self-contained and kept current. `CODESTYLE.md` requires ESM TypeScript imports, explicit public boundary types, file headers, comments above named functions and methods, inline comments for non-obvious simulation phases, `npm run validate`, and a line-count review before code changes are called complete. EDHB strongly prefers hand-written non-test code files below 600 lines; tests may exceed 600 lines when that keeps behavior coverage readable. `PRODUCT.md`, `ROADMAP.md`, and `ARCHITECTURE.md` are in scope because this change alters current user-visible behavior, future priorities, and durable simulation boundaries. `DESIGN.md` guides the visual quality review but should not need durable wording changes unless the implementation changes stable design language.

## Plan of Work

First, capture baseline browser evidence before any browser-visible code edits. Start the unchanged app with `npm run dev`, open it with `agent-browser`, and save desktop, narrow desktop or tablet, and mobile screenshots under `plans/15-enemy-types/screenshots/`. Save a short before video under `plans/15-enemy-types/videos/` showing the current drone-only enemy rendering.

Then update backend content and public types. In `src/backend/game/types.ts`, widen `EnemyTypeId`, add shield fields to `EnemyState` and `EnemySnapshot`, and add an internal `SupportShieldGrantState` shape. In `src/backend/game/content.ts`, add typed fields for innate enemy shields and support shield aura content. Replace the single-type wave shape with ordered `spawnGroups`, where each group includes `enemyType`, `enemyCount`, and `spawnInterval`, while the wave keeps `id`, `label`, and `startDelay`. Define twenty default waves with mixed groups and lock boss counts at 3, 5, 7, and 10 on waves 5, 10, 15, and 20.

Next, update wave spawning. `src/backend/simulation/waves.ts` should track the current spawn group and remaining enemies in that group. The first enemy in a wave still spawns immediately when the wave starts. Groups spawn sequentially with no extra delay between groups; after one group finishes, the next spawn uses the next group's interval.

Then add support shield behavior as focused backend helpers. Add a small helper module for support shield calculations so combat and snapshots use the same active-stack rules. Add a simulation module or functions that create missing support-target stacks after spawning and movement but before tower firing. Insert this phase into `Simulation.tick` after `moveEnemies` and before tower cooldowns and firing. Modify damage application so active support stacks absorb damage before innate shields and health. Capture the set of active support ids at the start of damage application so if a support dies in that same tick, its shields still protect allies for that tick. After cleanup, prune support shield stacks whose support source is no longer active.

Update snapshots so renderers can show shield state without importing content. Enemy snapshots should include `baseShieldHp`, `baseShieldMax`, `bonusShieldHp`, `bonusShieldMax`, and `supportShieldRadius`. The bonus fields should aggregate only active support stacks at snapshot time. The support radius should be non-null only for support enemies so the frontend can draw aura rings from snapshots.

Update the Pixi board renderer. Keep board and tower rendering unchanged, but draw enemy body styling from `enemy.enemyType`, draw a support aura ring for support enemies, and draw stacked bars above enemies: health, innate shield, and support bonus shield with visually distinct colors. The support-bonus shield color must be clearly different from innate shield so boosted `shielded` enemies show two separate shield segments. Use snapshot values only for shield amounts and aura radius.

Update tests. Prefer public `RunController` tests for spawning, snapshots, wave progression, and deterministic replay. Use focused direct simulation tests only where precise damage geometry or shield setup is needed. Cover all five enemy types, mixed spawn group ordering, boss counts on waves 5/10/15/20, innate shield absorption, support shield stacking, fast enemies receiving support shields, support enemies not receiving support shields, no recharge after depletion, leaving and re-entering aura range with a remaining stack, support death cleanup after same-tick protection, and deterministic scenario replay through mixed waves.

Update `README.md`, `PRODUCT.md`, `ROADMAP.md`, and `ARCHITECTURE.md` after behavior is implemented. `PRODUCT.md` should say multiple enemy types and support shields are current behavior and remove the drone-only limitation. `ROADMAP.md` should move initial enemy diversity out of near-term future while keeping richer status effects, final balance, and data-file content pipelines as future work. `ARCHITECTURE.md` should document mixed wave groups, shield state, support aura ownership, and the snapshot rendering boundary. `README.md` should avoid stale drone-only wording.

Finally, run validation and visual checks. Run focused tests as useful while developing, then run `npm run validate`. Capture after screenshots and videos at the same viewports and interaction points as the baseline. Compare before and after artifacts for distinct enemy cues, shield-bar readability, support aura visibility, overlap, clipping, spacing, and responsive quality. Run the required code-file line-count review and record any recommendation instead of silently implementing a follow-up split or dependency addition.

## Concrete Steps

Work from the repository root:

    cd /home/caleb/EDHB

Baseline browser evidence before frontend-visible edits:

    mkdir -p plans/15-enemy-types/screenshots plans/15-enemy-types/videos
    npm run dev -- --port 5173
    agent-browser open http://127.0.0.1:5173/
    agent-browser screenshot plans/15-enemy-types/screenshots/before-implementation-1.png
    agent-browser screenshot plans/15-enemy-types/screenshots/before-implementation-2.png
    agent-browser screenshot plans/15-enemy-types/screenshots/before-implementation-3.png
    agent-browser record start plans/15-enemy-types/videos/before-implementation-1.webm
    agent-browser record stop

During implementation, run focused checks:

    npm test
    npm run typecheck
    npm run build:frontend

Final validation:

    npm run validate

Expected final validation shape is successful typecheck, successful Vitest run, package build, and frontend build.

Before calling the plan complete, run the code-file line-count review:

    { rg --files src dev -g '*.ts' -g '*.tsx' -g '*.js' -g '*.jsx' -g '*.css' -g '*.html'; printf '%s\n' index.html vite.config.ts vitest.config.ts; } | sort -u | xargs wc -l | sort -nr

If any changed hand-written non-test code file is over 600 lines, or close enough that the next related feature is likely to push it over, record a concrete split or extraction recommendation and ask for user approval before implementing that follow-up.

## Validation and Acceptance

Backend acceptance is reached when a `RunController` run can spawn `drone`, `fast`, `shielded`, `support`, and `boss` enemies and snapshots expose the correct enemy type, health, innate shield, active support shield, radius, and support aura radius values. Default content must still contain twenty waves. Waves 5, 10, 15, and 20 must include exactly 3, 5, 7, and 10 bosses respectively.

Shield acceptance requires tests showing that damage consumes active support shield first, then innate shield, then health. Support shields stack from multiple support sources. `fast` enemies receive support shields. `support` enemies do not receive support shields. A depleted stack is not refilled by the same support. Leaving range makes that stack inactive; re-entering range reactivates only its remaining amount. If a support dies during a tick, its shields still protect allies for that tick, then disappear from surviving allies after cleanup.

Wave acceptance requires mixed spawn groups to spawn in authored order without requiring new public commands. Existing `startRun` behavior remains: wave 1 begins immediately and later waves auto-advance after the prior wave has spawned and cleared.

Frontend acceptance requires visible differentiation for all enemy types, visible support aura rings, and separate health, innate-shield, and support-bonus shield bars. Boosted `shielded` enemies must show two visually separate shield colors. Screenshots across desktop, narrow desktop or tablet, and mobile must show no obvious overlaps, clipping, unreadable text, or awkward shield-bar scaling.

Documentation acceptance requires `README.md`, `PRODUCT.md`, `ROADMAP.md`, and `ARCHITECTURE.md` to match implemented behavior. They must not claim final balance, status effects, armor, flying enemies, external content data files, or production content pipelines exist.

Full completion requires `npm run validate` to pass, before and after browser artifacts to be saved under this plan's artifact directories, this ExecPlan to be updated with outcomes and evidence, and the code-file line-count review to be recorded.

## Idempotence and Recovery

Validation commands are safe to repeat. Browser screenshots and videos can be overwritten if an early capture misses the intended state. The feature is additive to public enemy and snapshot data, but it changes the wave content shape; if type errors appear, search for stale `wave.enemyType`, `wave.enemyCount`, and direct `EnemyState` construction in tests.

If browser automation cannot connect, run `agent-browser doctor --offline --quick`, verify the Vite dev server is still running, and reopen the local URL. If port 5173 is busy, use another local port and record the actual URL in this plan.

If line-count review finds an over-limit or risky near-limit non-test file, stop and ask the user before implementing a split. Good likely follow-ups would be extracting shield rendering from `src/frontend/boardRenderer.ts` or shield calculations from combat into a focused helper module.

## Artifacts and Notes

The issue source is GitHub issue #11, `[feat] add enemy types`, which lists fast, shielded, shielder/booster, and boss enemies as desired additions. The planning discussion resolved the first implementation as a spiky mixed-wave feature with true support auras and stackable support shields.

Baseline artifact paths captured before implementation:

    plans/15-enemy-types/screenshots/before-implementation-1.png
    plans/15-enemy-types/screenshots/before-implementation-2.png
    plans/15-enemy-types/screenshots/before-implementation-3.png
    plans/15-enemy-types/videos/before-implementation-1.webm

Expected after-implementation artifact paths:

    plans/15-enemy-types/screenshots/after-implementation-1.png
    plans/15-enemy-types/screenshots/after-implementation-2.png
    plans/15-enemy-types/screenshots/after-implementation-3.png
    plans/15-enemy-types/videos/after-implementation-1.webm

Final validation transcript:

    npm run validate
    npm run typecheck
    npm test
    Test Files  5 passed (5)
    Tests  72 passed (72)
    npm run build
    npm run build:frontend
    vite v8.0.10 building client environment for production...
    785 modules transformed.
    built in 401ms

Final code-file line-count review excerpt:

    586 src/frontend/hudRenderer.ts
    511 src/backend/game/types.ts
    478 src/frontend/setupController.ts
    439 src/frontend/boardRenderer.ts
    387 src/backend/simulation/combat.ts
    246 src/backend/game/content.ts
    232 src/backend/simulation/waves.ts
    104 src/backend/game/enemyShields.ts
    65 src/backend/simulation/supportShields.ts

## Interfaces and Dependencies

No new npm dependencies are required.

At completion, `src/backend/game/types.ts` should include these public ids:

    export type EnemyTypeId = "drone" | "fast" | "shielded" | "support" | "boss";

Enemy snapshots should include:

    baseShieldHp: number;
    baseShieldMax: number;
    bonusShieldHp: number;
    bonusShieldMax: number;
    supportShieldRadius: number | null;

Wave content should use ordered spawn groups:

    export interface WaveSpawnGroupDefinition {
      enemyType: EnemyTypeId;
      enemyCount: number;
      spawnInterval: number;
    }

    export interface WaveDefinition {
      id: WaveId;
      label: string;
      startDelay: number;
      spawnGroups: readonly WaveSpawnGroupDefinition[];
    }

Support shield grants are internal mutable state. They may be represented as:

    export interface SupportShieldGrantState {
      sourceEnemyId: EntityId;
      hp: number;
      maxHp: number;
    }

The implementation should keep the public command boundary unchanged. `RunController.enqueueCommand`, `RunController.tick`, and `RunController.getSnapshot` remain the public way to drive and inspect runs.

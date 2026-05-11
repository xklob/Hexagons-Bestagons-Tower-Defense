# Enemy durability scaling

This ExecPlan is a living document. Keep `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` current as work proceeds.

This plan follows `PLANS.md` from the repository root. It is self-contained so a novice can restart from this file alone.

This file is saved at `plans/36-enemy-durability-scaling.md`.


## Purpose / Big Picture

Issue #105 makes later waves harder by scaling enemy durability per wave. A player should no longer be able to rely on one fully upgraded tower type to clear an entire twenty-wave level just because every enemy of the same type has the same health in every wave.

The approved first pass uses a linear wave-number multiplier: wave 1 enemies use `1x` base durability, wave 2 enemies use `2x`, wave 3 enemies use `3x`, and wave 20 enemies use `20x`. Durability means enemy health, innate shield capacity, and support-shield grant strength. Enemy speed, reward, leak damage, collision radius, and support aura radius do not scale in this pass.

The plan also changes shield damage semantics. A single damage packet can deplete all active shield layers on a target, but if the target had any active support shield or innate shield at the start of that packet, leftover damage from that packet stops before health. Later packets can damage health after all shields are gone.


## Progress

- [x] (2026-05-11 03:27Z) Issue #105, current worktree, wave spawning, default content, Campaign content, shield damage, `PLANS.md`, `CODESTYLE.md`, `PRODUCT.md`, and `ARCHITECTURE.md` reviewed.
- [x] (2026-05-11 03:27Z) Proposal pressure-tested with the repo-local `grill-me` workflow; user approved all-durability scaling, linear wave-number scaling, and all-shields/no-health shield absorption semantics.
- [x] (2026-05-11 03:28Z) Baseline `npm run coverage` captured before runtime source edits: statements 95.63%, branches 90.65%, functions 98.59%, lines 95.52%.
- [x] (2026-05-11 03:33Z) Wave-owned durability scaling implemented for default and Campaign runs.
- [x] (2026-05-11 03:33Z) Shield no-overflow behavior implemented.
- [x] (2026-05-11 03:33Z) Tests and durable docs updated; focused Vitest files and `npm run typecheck` passed.
- [x] (2026-05-11 03:35Z) Final coverage, coverage gates, validation, diff check, line-count review, and retrospective completed.


## Surprises & Discoveries

- Observation: Normal and Campaign runs already own their wave lists through `GameState.waves`, so scaling can be stored on `WaveDefinition` and applied by the shared spawn path.
  Evidence: `createGameStateFromBoard` clones `options.waves ?? DEFAULT_GAME_CONTENT.waves`, and `src/backend/simulation/waves.ts` reads scheduled waves from `state.waves`.
- Observation: Support shield strength is copied from each live support enemy when `updateSupportShieldGrants` creates a source-linked grant.
  Evidence: `src/backend/simulation/supportShields.ts` sets grant `hp` and `maxHp` from `support.supportShield.bonusShield`.
- Observation: Existing shield damage overflows from support shields into innate shields and health inside the same damage packet.
  Evidence: `applyDamage` currently subtracts support shields, then innate shield, then subtracts any remaining damage from `enemy.hp`.


## Decision Log

- Decision: Use wave-owned `enemyDurabilityMultiplier` metadata rather than hard-coding the wave index in the spawn helper.
  Rationale: Normal New Game and Campaign already use per-run wave content, and future per-level tuning can change wave metadata without changing scheduler code.
  Date/Author: 2026-05-11 / Codex
- Decision: Scale all durability: health, innate shields, and support-shield grant strength.
  Rationale: The user chose all durability so shielded enemies, bosses, and support-aura protection all remain meaningful as waves increase.
  Date/Author: 2026-05-11 / user
- Decision: Use the issue's linear wave-number formula for this first pass.
  Rationale: The user chose the example formula: wave 1 is `1x`, wave 2 is `2x`, and wave 20 is `20x`.
  Date/Author: 2026-05-11 / user
- Decision: A single oversized damage packet may deplete every active shield layer, but cannot spill into health if any shield existed at packet start.
  Rationale: The user clarified that shield should fully absorb one hit; applying that at packet granularity preserves deterministic multi-hit behavior.
  Date/Author: 2026-05-11 / user
- Decision: Skip UI mockups and browser screenshots.
  Rationale: This change is backend gameplay behavior and durable documentation. It does not change frontend layout, visual design, or responsive behavior.
  Date/Author: 2026-05-11 / Codex


## Outcomes & Retrospective

Implemented issue #105 as wave-owned enemy durability scaling plus shield one-hit absorption. Default and Campaign waves now carry `enemyDurabilityMultiplier` values from `1` through `20`, and the shared wave spawn path applies that multiplier to health, innate shields, and support-shield grant strength. Enemy speed, reward, leak damage, collision radius, and support aura radius remain unscaled.

Shield damage now treats each `DamagePacket` as one hit. If the target has active support shield or innate shield HP when that packet starts, the packet can deplete shield layers and still records shield-break effects, but leftover damage stops before health. A later packet can damage health once shields are gone.

The implementation stayed within existing backend boundaries: content owns wave metadata, `waves.ts` applies it while creating live enemies, `supportShields.ts` continues to grant from live support enemy stats, and `combat.ts` owns shield absorption semantics. No frontend UI or persistence changes were needed.

Validation passed with no meaningful coverage drop. Final branch coverage moved from 90.65% to 90.63%, far below the 2-point investigation threshold. All changed non-test source files remain under the 600-line preference.


## Context and Orientation

EDHB is a TypeScript hex tower-defense prototype. Authoritative gameplay lives under `src/backend/`; the browser frontend renders read-only `RunSnapshot` data and sends public commands through `RunController`.

Relevant files:

- `src/backend/game/content.ts` defines default enemy stats and default twenty-wave content.
- `src/backend/game/campaign.ts` builds the twenty-level Campaign catalog and per-level twenty-wave content.
- `src/backend/simulation/waves.ts` schedules waves and creates live `EnemyState` records at spawn time.
- `src/backend/simulation/supportShields.ts` creates support-shield grants from live support enemies.
- `src/backend/simulation/combat.ts` consumes damage packets, shield pools, health, death effects, and rewards.
- `tests/simulation.test.ts`, `tests/campaign.test.ts`, `tests/combatEffects.test.ts`, and `tests/backendCoverage.test.ts` cover the affected behavior.

Important terms:

- A wave-number multiplier is the one-based wave number used as a durability multiplier.
- Durability means enemy `hp`/`maxHp`, `baseShieldHp`/`baseShieldMax`, and support-shield grant `hp`/`maxHp`.
- A damage packet is one deferred hit record produced by tower combat and consumed by `applyDamage`.

Durable-doc context:

- `PRODUCT.md` should describe current player-visible rules for enemy durability scaling and shield absorption.
- `ARCHITECTURE.md` should describe where the multiplier is stored and where it is applied.
- `README.md` should mention the new wave difficulty behavior in its current feature summary.
- `ROADMAP.md`, `DESIGN.md`, `PLANS.md`, and `CODESTYLE.md` should not need changes because this pass does not change future direction, visual language, planning rules, or code style.

Code-style context:

- Runtime changes should keep gameplay authoritative in ordered backend systems.
- New public interfaces and named functions need comments.
- New behavior should ship with tests, preferably through `RunController` when practical.
- ExecPlan-driven code changes need baseline/final `npm run coverage`, `npm run coverage:check`, `npm run validate`, `git diff --check`, and final changed-file line-count review.


## Milestones

Milestone 1 captures the baseline and locks the data model. Run `npm run coverage` before runtime edits. Add `enemyDurabilityMultiplier` to `WaveDefinition`, have default and Campaign wave builders populate it from the one-based wave number, and preserve cloning in `createDefaultGameState.ts`. Acceptance: type definitions and content tests prove the multiplier exists on normal and Campaign waves.

Milestone 2 applies scaling at spawn time. In `src/backend/simulation/waves.ts`, calculate scaled durability from the current wave metadata and enemy definition, then write scaled health, innate shield, and copied support-shield bonus values onto spawned enemies. Acceptance: `RunController`-driven tests prove wave 1 uses base values, later waves use multiplied values, and support grants created from scaled support enemies use scaled `bonusShield`.

Milestone 3 changes shield absorption. Update the shield-consumption path so each damage packet records whether support or innate shield existed before damage, consumes support then innate shields, records shield-break effects as before, and discards any remaining damage before health when a shield was present at packet start. Acceptance: focused tests prove oversized hits break shields without damaging health, and a later packet can damage health after shields are gone.

Milestone 4 updates durable docs and validates. Update `PRODUCT.md`, `ARCHITECTURE.md`, and `README.md`; run focused tests, final `npm run coverage`, `npm run coverage:check`, `npm run validate`, `git diff --check`, and changed-file line-count review. Acceptance: validation passes, coverage does not drop significantly, and any file-size follow-up is recorded without unapproved refactoring.


## Concrete Steps

Baseline before runtime edits:

    npm run coverage

Focused implementation checks:

    npm run test:unit -- tests/simulation.test.ts tests/campaign.test.ts tests/combatEffects.test.ts tests/backendCoverage.test.ts

Final validation:

    npm run coverage
    npm run coverage:check
    npm run validate
    git diff --check
    wc -l <changed files>


## Artifacts and Notes

Baseline coverage:

    npm run coverage
    Test Files  18 passed (18)
    Tests  197 passed (197)
    Statements   : 95.63% (3334/3486)
    Branches     : 90.65% (1853/2044)
    Functions    : 98.59% (771/782)
    Lines        : 95.52% (3221/3372)

Focused implementation checks:

    npm run typecheck
    Passed.

    npm run test:unit -- tests/simulation.test.ts tests/campaign.test.ts tests/combatEffects.test.ts tests/backendCoverage.test.ts
    Test Files  4 passed (4)
    Tests  92 passed (92)

Final coverage:

    npm run coverage
    Test Files  18 passed (18)
    Tests  199 passed (199)
    Statements   : 95.64% (3342/3494)
    Branches     : 90.63% (1858/2050)
    Functions    : 98.59% (774/785)
    Lines        : 95.53% (3229/3380)

Coverage gates:

    npm run coverage:check
    src/frontend: lines 95.58%, functions 98.38%, branches 90.17%
    src/backend: lines 95.41%, functions 99.12%, branches 91.49%
    src: lines 95.53%, functions 98.60%, branches 90.63%

Full validation:

    npm run validate
    Passed typecheck, 18 unit test files with 199 tests, 12 tooling tests, 7 Playwright tests, package build, and frontend build.

Diff and line-count review:

    git diff --check
    Passed.

    wc -l src/backend/game/content.ts src/backend/game/campaign.ts src/backend/game/enemyShields.ts src/backend/simulation/waves.ts src/backend/simulation/combat.ts tests/simulation.test.ts tests/campaign.test.ts tests/combatEffects.test.ts tests/backendCoverage.test.ts README.md PRODUCT.md ARCHITECTURE.md plans/36-enemy-durability-scaling.md
       289 src/backend/game/content.ts
       132 src/backend/game/campaign.ts
       105 src/backend/game/enemyShields.ts
       259 src/backend/simulation/waves.ts
       490 src/backend/simulation/combat.ts
      2259 tests/simulation.test.ts
       479 tests/campaign.test.ts
       213 tests/combatEffects.test.ts
       421 tests/backendCoverage.test.ts
       212 README.md
       161 PRODUCT.md
       284 ARCHITECTURE.md
       150 plans/36-enemy-durability-scaling.md

No changed non-test TypeScript source file exceeds 600 lines. Test files were counted for visibility and remain exempt under `CODESTYLE.md`.


## Validation and Acceptance

The work is accepted when spawned enemies in every normal and Campaign run use wave-number durability scaling, support shields granted by scaled support enemies use the same multiplier, oversized shield-breaking hits do not overflow into health, later unshielded hits still damage health normally, durable docs match the behavior, and all required validation passes.

Coverage must be compared against the baseline. If any headline metric drops by at least two percentage points, or if changed behavior loses meaningful coverage, add tests before completion.


## Idempotence and Recovery

The implementation is deterministic and has no migration or persistence step. If the multiplier causes a behavior regression, revert the multiplier population or spawn-time scaling while leaving the shield tests as separate evidence if that rule is still desired. If shield absorption breaks multi-hit tower behavior, inspect individual `DamagePacket` creation rather than changing frontend state or snapshot readers.

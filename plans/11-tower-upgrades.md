# Add tower upgrades

This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds.

This plan follows `PLANS.md` in the repository root. Save this file at `plans/11-tower-upgrades.md`.

## Purpose / Big Picture

EDHB currently lets a player build, inspect, and sell towers, but tower power is fixed after placement. After this change, a player can click a placed tower in the Pixi canvas HUD, see its current level and next upgrade impact, spend money to upgrade that exact tower up to level 5, and use the stronger tower immediately. This creates a real mid-run economy choice between building new towers, upgrading existing towers, and selling upgraded towers for a partial refund based on total money invested.

GitHub issue #13 is `[feat] add tower upgrades system` at `https://github.com/xklob/EDHB/issues/13`. The issue asks for a basic upgrade system that increases shots per second, range, and damage, while leaving tower sidegrades, super towers, neighbor-combination towers, and inherited traits for future work. The implementation choices in this plan come from the planning discussion for this issue: five total levels, per-type upgrade ladders, incremental upgrade costs, aggressive cost scaling, fire-rate-heavy stat growth, boost range plus multiplier upgrades, upgrade commands targeted by placed tower id, max-level rejection notices, and instant cooldown refresh on successful upgrade.

## Progress

- [x] (2026-05-04T03:16Z) Verified the worktree is clean on `master`, confirmed issue #13 is still open with no comments, loaded the local `agent-browser` workflow, and reviewed the current build/sell/snapshot/HUD architecture.
- [x] (2026-05-04T03:20Z) Created this ExecPlan with the selected balance rules, command boundary, snapshot fields, visual evidence requirements, and documentation scope.
- [x] (2026-05-04T03:22Z) Captured baseline desktop, narrow desktop, and mobile screenshots plus a workflow video from the unchanged app before editing frontend-visible code.
- [x] (2026-05-04T03:27Z) Implemented backend upgrade state, command handling, stat/economy helpers, snapshots, exports, and behavior tests.
- [x] (2026-05-04T03:28Z) Implemented Pixi occupied-tower HUD upgrade controls, next-stat preview, and notice copy.
- [x] (2026-05-04T03:30Z) Updated `PRODUCT.md`, `ARCHITECTURE.md`, `ROADMAP.md`, and `README.md` so root docs match current behavior and future scope.
- [x] (2026-05-04T03:34Z) Ran final validation, captured after screenshots and video, compared visual artifacts, fixed mobile stat overlap, and recorded outcomes.

## Surprises & Discoveries

- Observation: Issue #13 is still open and still has no comments.
  Evidence: `gh issue view 13 --repo xklob/EDHB --comments --json number,title,state,body,comments,url` returned state `OPEN`, title `[feat] add tower upgrades system`, and an empty comments array.

- Observation: The current code already has placed tower inspection and selling, so upgrades should extend that selected occupied-tower panel instead of creating a new UI surface.
  Evidence: `src/frontend/main.ts` contains `drawPlacedTowerPanel`, `getSelectedPlacedTower`, a `sellButton`, and snapshot-backed placed tower stat rows.

- Observation: The baseline occupied-tower panel has room for another focused action on desktop, but mobile and narrow desktop will need compact next-stat copy.
  Evidence: `plans/11-tower-upgrades/screenshots/before-implementation-1.png`, `before-implementation-2.png`, and `before-implementation-3.png` show placed tower stats and `Sell +5` with no upgrade control.

- Observation: The existing direct-combat test helpers created `TowerState` objects by hand and had to be updated with level and investment fields.
  Evidence: `npm run typecheck` initially reported missing `level` and `totalInvested` in `tests/simulation.test.ts`; adding level `1` and content-derived `totalInvested` fixed the type error.

- Observation: The first after-implementation mobile screenshot had overlapping compact stat cells because four compact columns were too narrow for upgrade deltas.
  Evidence: The initial `plans/11-tower-upgrades/screenshots/after-implementation-3.png` capture showed `Range`, `Rate`, `Refund`, and `Dmg` values colliding; changing the compact grid to two columns and recapturing fixed the overlap.

## Decision Log

- Decision: Use five total tower levels.
  Rationale: The user chose five levels during planning. This gives enough progression to feel like a real tower-defense upgrade ladder while keeping the first implementation finite and testable.
  Date/Author: 2026-05-04 / Codex and user.

- Decision: Use explicit per-type upgrade ladders built from formulas, not one global mutable multiplier stored in the frontend.
  Rationale: The user chose per-type ladders and formula-derived numbers. Backend-owned helpers can generate exact stats for each current tower type while preserving room for future per-type content.
  Date/Author: 2026-05-04 / Codex and user.

- Decision: Use aggressive incremental upgrade costs, with each upgrade purchase paying only the next level's cost.
  Rationale: The user chose aggressive scaling and incremental costs. This makes upgrades powerful but meaningfully expensive and keeps the HUD easy to explain: pay the displayed next cost.
  Date/Author: 2026-05-04 / Codex and user.

- Decision: Selling an upgraded tower refunds half of total money invested, rounded down.
  Rationale: The user chose incremental costs and a sell rule that tracks total investment, so selling remains consistent with existing half-refund behavior while accounting for upgrade spending.
  Date/Author: 2026-05-04 / Codex and user.

- Decision: Upgrade commands target `towerId`, not tile id.
  Rationale: The user chose tower id. The frontend can still derive that id from the selected tile's `TowerSnapshot`, while the backend command precisely names the placed tower being changed.
  Date/Author: 2026-05-04 / Codex and user.

- Decision: Successful upgrades set the tower's current cooldown to ready.
  Rationale: The user chose instant refresh. Commands apply before autonomous systems in the tick, so an upgraded tower can fire later in the same tick if a target is in range.
  Date/Author: 2026-05-04 / Codex and user.

- Decision: Max-level upgrade attempts are rejected with a structured notice.
  Rationale: The user chose explicit rejection. This keeps the backend command boundary honest even when the frontend hides or disables the button.
  Date/Author: 2026-05-04 / Codex and user.

## Outcomes & Retrospective

Implemented and validated. EDHB now supports `upgradeTower` through the public command boundary, with five placed-tower levels, aggressive incremental costs, fire-rate-heavy stat growth, boost range and multiplier upgrades, same-tick cooldown refresh, max-level rejection, and upgraded sell refunds based on total investment. `TowerSnapshot` now exposes level, max level, total investment, upgrade cost, affordability, next-upgrade preview, and total-investment sell refund so the Pixi HUD stays snapshot-driven.

The Pixi occupied-tower panel now shows level, next cost, current-to-next stat deltas, an Upgrade action, a Sell action, and a disabled `Max Level` state. Documentation now describes upgrades as current behavior while keeping sidegrades, super towers, neighbor-combination towers, status effects, and richer upgrade branches as future work.

Validation passed with `npm run validate`, including 50 Vitest tests across 2 files, package build, and frontend build. Browser evidence was captured before and after implementation across desktop, narrow desktop, and mobile viewports, with extra after screenshots showing level 4 next-cost state and level 5 max-level disabled state.

## Context and Orientation

The public gameplay boundary is `RunController.enqueueCommand`, `RunController.tick`, and `RunController.getSnapshot` in `src/backend/game/RunController.ts`. Callers enqueue `GameCommand` values, the ordered simulation applies those commands at the start of a tick, and snapshots expose read-only state for tests and the Pixi frontend. Frontend code must not mutate `GameState` or duplicate gameplay constants that belong in backend content or snapshots.

The command, mutable state, and snapshot types live in `src/backend/game/types.ts`. The current command union is `BuildTowerCommand | StartRunCommand | SellTowerCommand`. A placed tower is represented by `TowerState` with its id, tower type, tile, range, fire rate, cooldown, and typed attack definition. A public placed tower is represented by `TowerSnapshot`, which already exposes current stats, boost-adjusted effective fire rate, cooldown remaining, and sell refund.

Static tower content lives in `src/backend/game/content.ts`. Shared tower stat helpers live in `src/backend/game/towerStats.ts`; this is the right place for level and upgrade stat helpers because combat and snapshots both need the same derived tower values. Shared economy helpers live in `src/backend/game/towerEconomy.ts`; this is the right place for upgrade cost and invested-refund calculations because commands and snapshots both need them.

The ordered simulation lives in `src/backend/simulation/Simulation.ts`. Commands are applied before wave spawning, enemy movement, tower cooldown updates, firing, projectile movement, damage, rewards, cleanup, wave advancement, and terminal-status updates. Upgrades should be handled beside build and sell commands so behavior stays deterministic and testable. Upgrades do not change board occupancy and must not reroute enemies.

The Pixi frontend lives in `src/frontend/main.ts`. It creates a `RunController`, renders from `RunSnapshot`, and sends commands through `enqueueAndStep`. The occupied-tower panel is drawn by `drawPlacedTowerPanel`; it currently shows placed stats and a sell button. Upgrades should extend this same panel with level, next-cost, next-stat delta, and upgrade button state. The frontend should send `{ type: "upgradeTower", towerId }` using `placedTower.id` from the latest snapshot.

The root control documents are in scope. `PRODUCT.md` must change because current user-visible capabilities change. `ARCHITECTURE.md` must change because the public command and snapshot contracts change. `ROADMAP.md` must change because basic upgrades move from near-term future work into implemented baseline while sidegrades and super towers remain future work. `README.md` should mention the new command and browser workflow. `DESIGN.md` and `CODESTYLE.md` guide validation and comments but should not change unless implementation reveals stale durable guidance.

`CODESTYLE.md` requires TypeScript ESM imports, explicit public boundary types, file header comments, documentation comments above classes/interfaces/functions/methods, and inline comments for non-obvious simulation or frontend state transitions. Tests follow the same commenting standards. `DESIGN.md` requires a professional UX quality pass across desktop, narrow desktop or tablet, and mobile viewports for frontend-visible changes.

## Plan of Work

First, capture baseline visual evidence before changing frontend-visible behavior. Start the unchanged app with `npm run dev -- --host 127.0.0.1`, use `agent-browser`, and save desktop, narrow desktop, and mobile screenshots under `plans/11-tower-upgrades/screenshots/`. The baseline should show building a tower and selecting the occupied tile: the current panel has placed stats and selling but no level or upgrade affordance. Save a workflow video under `plans/11-tower-upgrades/videos/`.

Then add backend upgrade content and economy helpers. In `src/backend/game/towerStats.ts`, export `TOWER_MAX_LEVEL = 5` plus helper functions that derive upgraded stats from a tower type and level. Level 1 must match the current base content exactly. Damaging towers use these level multipliers:

- range: `[1, 1.08, 1.16, 1.26, 1.38]`
- fire rate: `[1, 1.4, 1.9, 2.6, 3.5]`
- damage: `[1, 1.3, 1.7, 2.2, 2.8]`

Range and damage are rounded to the nearest integer. Fire rate is rounded to two decimal places. Bullet projectile speed/radius/max age, laser beam width, missile projectile speed/radius/max age, and missile splash radius do not change in this v1. Boost towers use the same range multipliers and upgrade their support multiplier as `1 + (baseMultiplier - 1) * fireRateMultiplierForLevel`, rounded to three decimal places. Boost towers remain non-damaging and keep `fireRate = 0`.

In `src/backend/game/towerEconomy.ts`, add helpers for upgrade cost and sell refund. The four upgrade cost multipliers are `[1.5, 2.5, 4, 6]`, applied to the base tower cost and rounded up to the nearest 5. The exact v1 next-level costs are: basic `15, 25, 40, 60`; laser `40, 65, 100, 150`; missile `55, 90, 140, 210`; boost `45, 75, 120, 180`. `calculateTowerSellRefund` should take total invested and return `Math.floor(totalInvested * 0.5)`.

Extend the public types. In `src/backend/game/types.ts`, add `level: number` and `totalInvested: number` to `TowerState`. Add `UpgradeTowerCommand` with `type: "upgradeTower"`, `towerId`, and optional `commandId`, then add it to `GameCommand`. Add notice codes `upgradeRejectedInvalidTower`, `upgradeRejectedMaxLevel`, `upgradeRejectedInsufficientMoney`, and `upgradeRejectedRunTerminal`. Add a snapshot type for next upgrade preview and extend `TowerSnapshot` with `level`, `maxLevel`, `totalInvested`, `upgradeCost`, `canAffordUpgrade`, and `nextUpgradePreview`.

Implement command behavior in `src/backend/simulation/Simulation.ts`. A new `applyUpgradeTower` handler should reject terminal runs, unknown tower ids, max-level towers, and insufficient money. On success it should compute the target next level, deduct that level's upgrade cost, add that cost to `tower.totalInvested`, set `tower.level`, apply upgraded range/fire-rate/attack stats, and set `tower.cooldownRemaining = 0`. Because commands apply before firing, the instant refresh can produce a shot later in the same tick. Do not mutate board pathing, enemies, projectiles, or combat effects during upgrade.

Update build and sell behavior. `createTower` should initialize `level = 1` and `totalInvested = definition.cost`. Selling should refund `calculateTowerSellRefund(tower.totalInvested)`. `TowerSnapshot.sellRefund` should use total invested so the Pixi HUD displays the same value the backend will pay.

Update snapshots in `src/backend/game/snapshot.ts`. The tower catalog can stay focused on buildable base content. Placed tower snapshots should expose level, max level, total invested, current stats, sell refund, next upgrade cost, affordability, and next upgrade preview. The preview must be `null` at level 5. When below max level, the preview should include next level, cost, range, fire rate, effective fire rate, damage, and fire-rate multiplier where those values apply. To compute preview effective fire rate, apply the upgraded stats to a temporary copy of the selected tower and reuse the existing boost-aware helper. For boost-tower previews, effective fire rate remains `0`.

Add or update tests in `tests/simulation.test.ts`. Tests should drive behavior through `RunController` except where a focused setup needs direct mutable state. Cover successful upgrades, exact cost scaling for multiple tower types, stat changes by level, invalid tower rejection, max-level rejection, insufficient-money rejection, terminal-run rejection, sell refund after upgrades, instant cooldown refresh with same-tick firing, boost upgrade changing another tower's effective fire rate in snapshots, and `nextUpgradePreview` becoming `null` at level 5.

Update the Pixi HUD. In `src/frontend/main.ts`, add an `upgradeButton` beside or above the existing sell button in the occupied-tower panel. Add frontend notice text for the new backend notices. `drawPlacedTowerPanel` should show `Level X/5`, current stats, next cost, compact deltas for range, fire rate, damage, and boost multiplier when applicable, and a max-level state at level 5. `updateHudControls` should show the upgrade button only in occupied-tower mode, set its label to `Upgrade -N`, disable it when max level, unaffordable, or terminal, and keep `Sell +N` visible. If mobile space is tight, prefer compact next-delta rows over a full five-level table.

Update root documentation after behavior works. `PRODUCT.md` should say upgrades exist, describe five levels, instant refresh, strong fire-rate-heavy progression, upgraded sell refunds, and the current limitations that sidegrades/super towers are still absent. `ARCHITECTURE.md` should describe `upgradeTower`, level state, helper ownership, snapshot preview fields, and the fact that upgrades do not affect pathing. `ROADMAP.md` should move basic tower upgrades out of future near-term wording while keeping status effects, sidegrades, super towers, and richer synergies as future work. `README.md` should mention the command and browser flow.

Finally, run validation and capture after evidence. Use `npm run validate` as the final command. Restart or reuse the dev server, capture after screenshots at the same viewports and a workflow video showing build, upgrade, stat preview, immediate attack readiness, max level or disabled state, and sell refund after upgrades. Compare before and after artifacts for layout quality, text fit, button alignment, disabled affordance, and responsive behavior. Update this plan's progress, discoveries, outcomes, artifact paths, and validation transcript before calling the work complete.

## Concrete Steps

Run commands from `/home/caleb/EDHB`.

Before frontend-visible edits:

    agent-browser skills get core
    mkdir -p plans/11-tower-upgrades/screenshots plans/11-tower-upgrades/videos
    npm run dev -- --host 127.0.0.1
    agent-browser open http://127.0.0.1:5173/
    agent-browser screenshot plans/11-tower-upgrades/screenshots/before-implementation-1.png
    agent-browser screenshot plans/11-tower-upgrades/screenshots/before-implementation-2.png
    agent-browser screenshot plans/11-tower-upgrades/screenshots/before-implementation-3.png
    agent-browser record start plans/11-tower-upgrades/videos/before-implementation-1.webm
    agent-browser record stop

During backend implementation:

    npm test
    npm run typecheck

During frontend implementation:

    npm run build:frontend

Final validation:

    npm run validate

Expected final validation should show typecheck succeeding, both Vitest test files passing, the package build completing, and the frontend build completing.

## Validation and Acceptance

Backend acceptance is demonstrated by Vitest tests. A successful basic upgrade should build a basic tower for `10`, upgrade it to level 2 for `15`, reduce money from `90` to `75`, set level `2`, set total invested `25`, increase fire rate from `1.5` to `2.1`, increase range from `125` to `135`, increase damage from `12` to `16`, and set cooldown to `0`. Repeated upgrades to level 5 should use costs `15, 25, 40, 60`, reach level 5, and then reject one more upgrade with `upgradeRejectedMaxLevel`.

Economy acceptance requires selling after upgrades to refund half of total invested rounded down. A basic tower upgraded once has total invested `25` and sells for `12`. Snapshot `sellRefund` must show `12` before the sell command, and the backend must pay that same amount.

Snapshot acceptance requires every placed tower snapshot to include `level`, `maxLevel`, `totalInvested`, `upgradeCost`, `canAffordUpgrade`, and `nextUpgradePreview`. The preview exists below level 5 and is `null` at level 5. The frontend must use these snapshot fields and must not compute upgrade costs from duplicated constants.

Combat acceptance requires a successful upgrade to refresh cooldown to ready. A focused test should put a tower on cooldown with a valid target in range, enqueue an upgrade, tick once, and observe that a new attack can occur in that same tick. Already-fired projectiles and combat effects should keep their existing damage/effect fields.

Frontend acceptance is demonstrated in the browser. Build a tower, select it, observe level and next upgrade preview, press Upgrade, observe money decrease, level and stats increase, and the next cost update. At level 5 the upgrade control must be disabled or visibly unavailable. Selling an upgraded tower must show and pay a higher refund based on total invested.

Visual acceptance requires direct comparison of before and after desktop, narrow desktop or tablet, and mobile screenshots. Apply the `DESIGN.md` quality bar: the occupied-tower panel must not clip or overlap text, upgrade and sell buttons must have intentional padding and alignment, disabled states must still read as controls, repeated gaps must remain consistent, and the board must remain the primary visual object.

Documentation acceptance requires `PRODUCT.md`, `ARCHITECTURE.md`, `ROADMAP.md`, and `README.md` to match implemented behavior. They must not claim sidegrades, super towers, neighbor-combination towers, status effects, saved upgrades, or external content data files exist.

Final acceptance requires `npm run validate` to pass, before and after screenshots and videos to exist at the paths listed in this plan, this ExecPlan to be updated with outcomes and evidence, and `git status` to show only intentional changes.

## Idempotence and Recovery

All validation commands are safe to repeat. Browser screenshots and videos can be overwritten if an early capture misses the intended selected-tower state or exposes a layout issue. The upgrade command is additive to the public command union, so existing build, sell, start, and scenario flows should keep passing throughout implementation.

If the focused Vitest command flags behave unexpectedly, fall back to plain `npm test` because this repository uses Vitest rather than Jest. If `agent-browser` cannot connect to the app, run `agent-browser doctor --offline --quick`, verify the Vite dev server is still running, and reopen `http://127.0.0.1:5173/`.

If the occupied-tower panel becomes cramped on mobile, shorten next-delta labels and show only the most important upgrade deltas instead of adding another panel. Required visible fields are tower level, next cost or max-level state, upgrade action when available, sell refund, and current core stats.

## Artifacts and Notes

Baseline evidence paths captured before frontend-visible edits:

    plans/11-tower-upgrades/screenshots/before-implementation-1.png
    plans/11-tower-upgrades/screenshots/before-implementation-2.png
    plans/11-tower-upgrades/screenshots/before-implementation-3.png
    plans/11-tower-upgrades/videos/before-implementation-1.webm

After-implementation evidence paths:

    plans/11-tower-upgrades/screenshots/after-implementation-1.png
    plans/11-tower-upgrades/screenshots/after-implementation-2.png
    plans/11-tower-upgrades/screenshots/after-implementation-3.png
    plans/11-tower-upgrades/screenshots/after-implementation-4.png
    plans/11-tower-upgrades/screenshots/after-implementation-5.png
    plans/11-tower-upgrades/videos/after-implementation-1.webm

Change note: This plan was created before implementation to lock the selected upgrade count, command target, balance formulas, economy behavior, instant refresh semantics, snapshot contract, UI shape, validation requirements, and root-document updates. The reason is to make issue #13 restartable without relying on chat context.

Change note: This plan was updated after baseline capture to record completed visual evidence and the observed absence of an upgrade action in the occupied-tower panel. The reason is to preserve the required before state before frontend-visible implementation begins.

Validation transcript summary:

    npm run validate
    Test Files  2 passed (2)
    Tests  50 passed (50)
    vite build completed successfully

Visual comparison summary: The after screenshots show the occupied-tower panel with `Level 2/5`, next upgrade cost, stat deltas, `Upgrade -25`, and `Sell +12` on desktop, narrow desktop, and mobile. The first mobile after capture revealed overlapping compact stat cells; the compact stat grid was changed from four columns to two columns and the after screenshots were recaptured. `after-implementation-5.png` shows the level 5 `Max Level` disabled state with no clipping or overlap.

Change note: This plan was updated after implementation to record completed backend, frontend, documentation, validation, visual evidence, the mobile layout fix, and final outcomes. The reason is to keep the living plan accurate for future contributors.

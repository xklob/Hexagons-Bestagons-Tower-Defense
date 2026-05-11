# Product State: EDHB

`PRODUCT.md` is the durable source of truth for what EDHB does right now. It describes current user-visible and contributor-visible behavior, not roadmap intent.

## 1. Product Summary

EDHB is an early local prototype for a 2D hex tower-defense game. It is currently for developers and agents building deterministic game rules and the first browser rendering surface.

The product helps contributors run and validate deterministic tower-defense scenarios in TypeScript, author playable hex maps, play a first local Campaign progression path, then inspect a hybrid browser frontend that renders and sounds those snapshots. A successful current outcome is a reproducible simulation run where commands create different tower types, build cheap walls, convert walls into regular towers, upgrade placed towers, start an authored mixed-enemy wave sequence, reroute enemies, apply bullets, lasers, missiles, tower boost auras, enemy support-shield auras, shielded damage, rewards, expose the result through snapshots, and let the frontend display and play generated combat audio for that state without owning game rules.

## 2. Users and Jobs To Be Done

- Simulation developers need a small, tested core that makes game-rule behavior explicit before UI decisions are made.
- Game designers need a place where tower, enemy, wave, pathing, and projectile rules can become executable and testable.
- Frontend developers need a lightweight browser entry point that shows how to render snapshots and submit commands without mutating backend state.
- Coding agents need durable root documents, an npm toolchain, and concrete validation commands so changes can be made without relying on chat context.
- Coding agents need local workflow skills for browser capture and screenshot UX review so UI regressions are inspected deliberately before frontend-visible work is called complete.
- Coding agents and frontend contributors need a pre-implementation UI mockup workflow so substantial browser UI additions, refactors, and responsive design choices can be compared before code is written.

## 3. Current Capabilities

### Headless Run Controller

`Core`: `RunController` accepts queued simulation commands, can apply queued commands without advancing autonomous systems, advances the run by fixed ticks, and returns read-only snapshots. The current command set includes `buildTower`, `convertWall`, `upgradeTower`, `sellTower`, `setTowerTargetMode`, and `startRun`.

### 60 Hz Simulation

`Core`: The simulation exports `TICK_RATE = 60` and `FIXED_DT = 1 / 60`. The simulation is deterministic for the same initial state, command sequence, and tick count.

### Hex Pathfinding and Rerouting

`Core`: Generated boards use axial hex coordinates. Builds preview the board, run pathfinding, and commit only when future spawned enemies and active enemies still have routes to the goal. If a tower is built on an enemy's projected route, the enemy reroutes when possible.

### Generated Maps

`Core`: Fresh runs are created from deterministic map settings. The supported shapes are square, hexagon, and spiral. Square and hexagon maps accept radius values from `2` through `6`; spiral maps accept radius values from `4` through `6`. The default run uses `{ shape: "spiral", radius: 4 }`. Spiral maps start from a true hex outline and remove an interior spiral wall so the remaining board routes from an outside entrance to the exact center goal tile `0,0`.

### Custom-Authored Maps

`Core`: Custom-authored maps are JSON-friendly records with a stable id, label, entrance coordinate, goal coordinate, and present tile coordinates. Present tiles are walkable unless occupied by a tower; missing tiles are walls. Present tiles are buildable by default except entrance and goal, and authors can mark individual present tiles as non-buildable. Authored maps must contain 5 through 250 unique tiles, one present entrance, one present goal, and at least one valid entrance-to-goal path. Checked-in project-authored maps live only as JSON files under `assets/authored-maps/`, and callers can create a run with `createGameStateFromAuthoredMap`.

### Initial Tower Diversity

`Core`: Default tower content includes four regular tower types plus one wall type. `basic` towers fire free, non-homing bullet projectiles with an initial lead direction toward the selected enemy's predicted route position. `laser` towers use board-wide target selection and apply instant piercing line damage through every enemy intersecting the beam segment until it reaches the current board edge. `missile` towers launch with the same route-aware lead behavior, then steer as homing missiles toward a sticky target. A missile keeps its launch target while that enemy remains active, re-acquires the closest active enemy after the stored target dies, leaks, or disappears, and loiters by turning in a tight circle when no active target exists. Missiles explode on first enemy hit and damage enemies inside the splash radius. `boost` towers do not damage enemies directly; they apply a non-stacking fire-rate aura to nearby non-boost towers when those towers reset cooldowns.

### Buildable Walls

`Core`: `wall` entries cost `3`, occupy and block board tiles through the same path-preserving build flow as regular towers, never attack, never draw a range, and have a maximum level of `1`. Walls sell through the normal `sellTower` command for half of total investment rounded down, so a fresh wall refunds `1`. A `convertWall` command can convert a placed wall into `basic`, `laser`, `missile`, or `boost` by spending the target tower's base cost minus the wall's current investment. Conversion preserves the same tower id, tile, board blockage, path version, active enemy routes, projectiles, and combat effects while changing the placed tower's type, level-one stats, total investment, cooldown, and targeting support.

### Tower Targeting

`Core`: Each placed attacking tower has targeting settings. New attacking towers default to `farthestAlongPath`, which preserves the original behavior of attacking the in-range enemy farthest toward the goal. Other supported modes are `earliestAlongPath`, `nearestToTower`, `farthestFromTower`, `weakest`, and `strongest`. Weakest and strongest compare current durability, meaning health plus innate shield HP plus active support-bonus shield HP. The public `setTowerTargetMode` command updates targeting for attacking towers during non-terminal runs. Boost towers and walls do not attack and reject targeting commands.

### Tower Upgrades

`Core`: Regular placed towers have five total levels. An `upgradeTower` command targets a placed tower by tower id, spends the displayed next-level cost, updates that tower's level, range, fire rate, and attack stats, and immediately readies the tower's next shot. Attacking towers receive fire-rate-heavy upgrades with range and damage growth. Boost towers remain non-damaging support towers, but upgrades increase their aura range and fire-rate multiplier. Walls are max-level at level 1 and use `convertWall` instead of normal upgrade behavior. Upgrade attempts are rejected for missing tower ids, max-level towers, insufficient money, and terminal win or loss states.

### Enemy Diversity and Shields

`Core`: Default enemy content includes `drone`, `fast`, `shielded`, `support`, and `boss` enemy types. Fast enemies trade durability for speed. Shielded enemies and bosses spawn with innate shields that absorb damage before health. Support enemies project a stackable shield aura to nearby non-support enemies, including fast enemies, shielded enemies, drones, and bosses. Each support-target pair grants one bonus shield stack; depleted stacks do not recharge, stacks become inactive outside that support's current range, and stacks disappear after the granting support dies or leaks. Damage consumes active support-bonus shields first, then innate shields, then health. If a damage packet starts while the target has active support-bonus shield or innate shield HP, that packet can break shield layers but any leftover damage stops before health; later packets damage health after shields are gone.

### Projectiles, Effects, and Collision

`Core`: Bullet and missile towers calculate an initial lead point along the selected enemy's current route. Basic bullets keep that fixed velocity after launch. Missiles store the selected enemy id, steer toward that stored target after launch, re-acquire the closest active enemy when the stored target is no longer active, and keep moving while turning when no active target is available. Bullet and missile projectiles use swept segment-against-circle collision so fast shots do not pass through enemies between ticks. A projectile can still hit a different enemy than the one that informed the initial aim because physical collision remains authoritative. Laser beams, missile explosions, enemy deaths, and innate or support-bonus shield breaks create short-lived structured combat effects for renderers; those effects do not drive game rules.

### Damage and Economy

`Core`: Damage packets are applied in one system. Non-missile projectile hits create short-lived `projectileImpact` combat effects before damage is applied so presentation layers can play hit feedback without inferring from projectile cleanup. Dead enemies are cleaned up and grant money rewards. Enemies that reach the goal reduce player health. Selling a tower during `ready` or `running` states refunds half of that tower's total invested cost rounded down, removes the tower, frees its tile, recomputes the board path, and immediately reroutes active enemies from their current tiles. Selling is rejected after terminal win or loss states.

### Wave Content Library

`Core`: Default content includes twenty typed wave definitions in `src/backend/game/content.ts`. Waves are authored as ordered spawn groups so one wave can mix enemy types with per-group counts and spawn intervals. Enemy spawn intervals are globally tripled from the original dense authored cadence so normal and Campaign waves have clearer spacing. Each wave also carries an enemy durability multiplier: wave 1 uses `1x`, wave 2 uses `2x`, and wave 20 uses `20x` health, innate shield capacity, and support-shield grant strength. The default run includes boss waves on waves 5, 10, 15, and 20 with 3, 5, 7, and 10 bosses respectively. A `startRun` command starts the sequence once; wave 1 begins immediately, and later waves advance automatically after the prior wave has spawned and cleared. Each run now owns its wave definition list, so campaign runs can use per-level wave content while normal New Game runs keep the default sequence.

### Campaign Levels

`Core` / `Frontend`: Campaign v1 defines twenty compiled level definitions in `src/backend/game/campaign.ts`, with matching checked-in map files under `assets/campaign-levels/`. Each level has its own authored map JSON file and twenty generated wave definitions that ramp enemy counts and enemy mix across the campaign; the late-game ramp reaches large mixed waves of roughly one hundred enemies. Campaign waves use the same wave-number durability multiplier as normal runs so per-level content can later tune from a shared baseline. The browser Campaign level select can open any loaded level, including locked levels, in the existing map editor so contributors can author later levels without playing through progression.

The browser setup hub exposes a `Campaign` path. The level-select screen shows all twenty levels, uses map previews from validated authored maps, unlocks Level 1 by default, disables starting locked levels, and stores completed/unlocked progress in versioned browser localStorage. Each level card has a separate `Edit Map` action that loads that level's authored map into the setup editor. When served by `npm run dev`, `Save Campaign` writes the validated editor draft back to the matching checked-in `assets/campaign-levels/level-NN.json` file through a local-only Vite API; static builds remain read-only. Winning a campaign run marks that level complete and unlocks the next level on the same browser profile. Campaign terminal overlays can continue to the next unlocked level, retry the current level, return to level select, or return to the main menu. Campaign runs expose campaign metadata through snapshots so the command shell can display the current level near the wave readout. This is local prototype progression and local content authoring only, not a production account, cloud save, or durable multi-slot save system.

### Snapshots and Notices

`Core`: `RunSnapshot` exposes tick, time, status, health, money, wave progress, campaign metadata when applicable, board, map source, generated map settings when applicable, path, towers, tower catalog, enemies, projectiles, combat effects, render-relevant board and entity stats, and structured `SimulationNotice` records. The wave progress fields include current wave identity, current wave number, next wave identity, next wave number, current and next wave enemy-type composition counts, total wave count, remaining unspawned enemies, spawned and cleared counts, countdowns for the next spawn or wave, and a normalized progress ratio. The render-relevant stats include the board tile radius, tower type, tower attack kind, tower targeting mode, tower cost, tower level, maximum tower level, total tower investment, tower range, tower fire rate, current boost-adjusted placed-tower fire rate, placed-tower sell refund, next upgrade cost and preview, wall conversion options, tower damage, projectile speed, projectile radius, projectile max age, missile turn rate, laser beam width, missile splash radius, live projectile target id, boost fire-rate multiplier, enemy type, enemy maximum health, enemy radius, enemy innate shield, enemy active support-bonus shield, and support aura radius so frontend code does not copy gameplay constants. Notices use stable codes such as `buildRejectedNoPath`, `sellRejectedNoTower`, `upgradeRejectedMaxLevel`, `convertRejectedInvalidTarget`, and `targetingRejectedUnsupportedTower`; user-facing UI text is not part of the current simulation product.

### Scenario Replay Tooling

`Core`: `runScenario` accepts named TypeScript scenario definitions with scheduled `GameCommand` values, advances a `RunController` for a fixed number of ticks, and returns compact per-tick trace frames plus the final `RunSnapshot`. Scenario tooling is for deterministic engine tests and debugging, not for saved replay files or content authoring.

### Hybrid Browser Frontend

`Frontend`: `npm run dev` serves a Vite-powered browser frontend from `index.html` and `src/frontend/`. The UI is branded as HexagonsBestagons. Pixi.js owns the top-down battlefield canvas: board cells, route, selected-tile highlights, tower build ghost previews, range previews for finite non-laser towers, regular towers with dark board-colored interiors, accent-colored hex core details, and body-bound level accents that use filled vertex hexes with inward echo nodes for Basic, armor fang plates for Laser, nested corner shields for Missile, and a gold nested-corner fallback with one visible layer per level for Boost, wall blockers without regular level accents, visually distinct enemies, support aura rings, enemy health bars, innate shield bars, support-bonus shield bars, projectiles, board-clipped laser beams, missile explosion rings and bright neon spark particles, enemy death neon spark particles, shield-break neon spark particles, boost aura rings, and combat effects. The frontend also owns generated local combat sounds through `@pixi/sound`: Basic shots and impacts, Laser shots, Missile launches, and Missile explosions play from newly observed snapshot ids after a browser gesture unlocks audio, and a top-rail toggle mutes future playback. A centered DOM setup hub owns the first screen, immediate start, Campaign level select, Campaign map editing entry points, generated-map setup with a live snapshot-backed map preview, project-authored and session-imported map selection, the custom authored map editor, project save/delete during local development, local-dev Campaign map save, and JSON copy/import. After start, DOM command panels own the gameplay command shell: top-right pause/sound/reset controls, `0.5x`/`1x`/`2x`/`4x` speed controls, terminal win/loss overlay actions, resources, campaign level status when applicable, wave status, tower picker including Wall with level-one tower drawings, selected-tile details, placed-tower inspection stats, build/upgrade/sell actions, wall conversion actions, target-mode controls, desktop sidebar tabs, implemented build/target/intel sections, and responsive mobile bottom navigation.

The frontend opens on a simple main-menu setup hub over the generated default spiral map preview. Campaign opens a responsive level-select grid with four cards per row on desktop, two on narrower screens, and one on mobile; locked levels remain visible, their start actions are disabled, and their edit actions remain available for content authors. New Game Settings shows generated shape and radius controls beside a same-sized live map preview on desktop, with the panels stacking on smaller screens. The preview is drawn from the current run snapshot and updates immediately when shape or radius changes. Authored maps can be copied as JSON and imported from pasted JSON for the current browser session. Valid selected or edited authored maps can be saved to the project with a prompted map name, which writes one JSON file and the catalog index under `assets/authored-maps/` through a local-only Vite dev-server API. Campaign-sourced editor drafts can be saved to their matching `assets/campaign-levels/level-NN.json` file through a separate local-only Vite API that derives the filename from compiled Campaign metadata. Existing project-authored maps can also be deleted from that local frontend. Editor actions that would make the authored map invalid, such as erasing the only entrance-to-goal route, report the validation problem and keep the previous valid draft so later valid editor actions still work. Pressing `Start Game` creates a `RunController` from the selected generated or authored map, enqueues the public `startRun` command, and switches to the gameplay command shell. Starting an unlocked campaign level creates a campaign-specific run from that level's authored map and waves, enqueues the same public `startRun` command, and switches to the same gameplay command shell paused with a current-level readout so the player can build before enemies advance. Resetting during gameplay returns to the setup hub and unlocks normal setup selection for the next run. When a run reaches win or loss, a centered overlay appears above the board and command panels. Normal runs can be retried or returned to the main menu. Campaign runs can also return to level select, and completed campaign levels can advance directly to the next unlocked level. Board clicks select tiles after setup is locked; build, wall double-click auto-build, wall conversion, upgrade, sell, and target-mode changes submit public commands through the same backend boundary. The sound toggle changes only frontend playback; it does not pause, tick, or mutate the simulation. The speed selector changes only browser playback by scaling fixed-step accumulation before `RunController.tick(FIXED_DT)` calls; it does not change backend `FIXED_DT`, commands, snapshots, or simulation rules. When the browser is paused, commands still apply and refresh snapshots, but enemies, projectiles, cooldowns, waves, combat effects, and combat audio triggers do not advance until the run is resumed. Gameplay scale, map source, campaign metadata, tower stats, targeting, range, health, wave, upgrade, wall conversion costs, enemy shields, support aura radius, projectile target ids, and collision-radius values used for drawing, audio triggers, or readouts come from snapshots or public setup constants. Command-shell distance and speed readouts convert snapshot world units into board-relative display units where one hex diameter equals `10`, and missile turn-rate readouts convert snapshot radians per second into degrees per second. These conversions affect copy only, not gameplay behavior or Pixi drawing scale. It is a local development surface, not a deployed application, accessible final UI, production content management system, production save system, or complete game interface.

### Agent Runtime Defaults

`Core`: `.codex/config.toml` configures trusted Codex sessions for this repository with `gpt-5.5` as the default model. Repo-local agent skills under `.agents/skills/` provide contributor workflow support: `agent-browser` points agents to the installed browser automation workflow, `review-ui-screenshots` defines the systematic UI screenshot review expected after frontend-visible changes, `ask-questions-if-underspecified` supports high-risk clarification before implementation, `grill-me` pressure-tests ExecPlan scope and milestones before approval, and `ui-mockups` defines the pre-implementation workflow for generating selectable UI mockup options for substantial frontend presentation work.

### UI Mockup Workflow

`Core`: The repository includes `.agents/skills/ui-mockups/SKILL.md` for substantial UI additions, UI refactors, major responsive/layout changes, and design-direction choices that should be resolved before implementation. The skill uses `npm run stitch:mockups` and Google Stitch to generate several selectable mockup options under `plans/<plan-stem>/mockups/`. It can use a local image, HTML/CSS file, or Google Stitch export bundle as a style reference, copying approved sample artifacts into the plan folder and extracting style signals into `reference-style.json` and `reference-style.md`. The default rule is style-only influence: the sample guides palette, typography, density, spacing, radius, shadows, and component feel, while the requested EDHB feature controls layout, content, and workflow.

## 4. Core Workflows

### Validate the Simulation

A contributor installs dependencies with `npm install`, runs `npm run validate`, and expects typechecking, tests, package build, and frontend build to pass. For ExecPlan-driven code changes, the contributor also runs `npm run coverage` before and after implementation to compare Vitest coverage for TypeScript source and add tests if coverage drops significantly. The workflow ends with proof that both the TypeScript simulation package and browser frontend are healthy.

A contributor creating or materially revising an ExecPlan invokes `.agents/skills/grill-me/SKILL.md` after repository discovery and before milestone approval. The workflow asks only plan-shaping questions that the repository cannot already answer, recommends a concrete answer for each, and records resolved decisions in the ExecPlan so implementation starts from challenged scope instead of implicit assumptions.

### Run a Headless Scenario

A caller creates a `RunController`, optionally creates an initial state with public map settings through `createGameState` or with a custom authored map through `createGameStateFromAuthoredMap`, enqueues build, wall conversion, upgrade, sell, targeting, and `startRun` commands, advances ticks with `tick(FIXED_DT)`, and reads `getSnapshot()` to inspect the result. Callers that need command validation and snapshot refresh without autonomous simulation advancement can drain pending commands with `applyQueuedCommands()`. The workflow ends at a snapshot, not at a rendered screen.

### Run a Scenario Definition

A contributor defines a scenario with a name, tick count, and commands scheduled by tick, then calls `runScenario`. The workflow ends with a final snapshot and trace frames that can be compared in tests.

### Run the Browser Frontend

A contributor runs `npm run dev`, opens the local Vite URL, starts from the setup hub, chooses generated map settings while watching the live preview update, chooses an authored map before the first start, optionally edits an authored map, saves it into the project catalog, deletes project-authored maps, copies or imports authored map JSON, and presses `Start Game` to lock setup and start waves. Editor clicks that would break authored-map validation are rejected without changing the active draft. During gameplay the contributor uses the top-right DOM controls to pause/resume, choose `0.5x`, `1x`, `2x`, or `4x` browser playback speed, and reset back to the setup hub, uses desktop sidebar tabs or mobile bottom tabs to switch build, target, and intel panels, selects a tile on the Pixi board after setup is locked, previews the selected tower body and range on open tiles, builds from the selected-tile command panel, double-clicks valid empty board tiles to auto-build walls, clicks wall tiles to convert them into regular towers, clicks occupied tower tiles to inspect placed-tower stats, upgrades selected regular towers from the displayed next-level preview, changes attacking tower targeting modes from the target panel, and sells selected towers or walls for the displayed half-investment refund while the run is not terminal. When the run ends, the overlay offers replay or main-menu navigation without forcing the contributor through the reset button. The workflow ends with visual confirmation that the frontend consumes snapshots and sends public commands while the backend remains authoritative.

### Play Campaign

A contributor runs `npm run dev`, clicks `Campaign` on the setup hub, and sees twenty campaign level cards. With default localStorage progress, Level 1 is enabled and later levels are locked. Clicking an unlocked level starts a paused campaign run through the same backend command boundary as normal play, but the run carries campaign metadata and that level's own waves. The player resumes when ready after placing initial towers. Clicking `Edit Map` on any loaded level opens that level's authored map in the existing setup editor; `Save Campaign` writes the validated draft to the matching checked-in Campaign JSON file only when the local Vite API is available. Winning the level marks it complete in `edhb.campaignProgress.v1`, unlocks the next level, and preserves that progress across browser reloads on the same profile. The terminal overlay lets the contributor continue directly to the next unlocked level, retry the current level, return to level select, or return to the main menu.

### Choose UI Mockup Direction

For meaningful UI additions or refactors, a contributor can invoke `.agents/skills/ui-mockups/SKILL.md` while creating or refining the ExecPlan. The workflow reads the active plan and `DESIGN.md`, prepares a feature prompt, optionally copies a local reference sample into `plans/<plan-stem>/mockups/reference/`, and runs `npm run stitch:mockups` to create several PNG and HTML options when Stitch credentials are configured. The contributor presents the options to the user, records the chosen direction in `plans/<plan-stem>/mockups/decision.md` and the ExecPlan `Decision Log`, then implements from that selected direction. This workflow happens before code changes and does not replace final before/after screenshot evidence or screenshot UX review.

## 5. Product Constraints and Known Limits

- The frontend is an early hybrid browser game surface with a Pixi.js battlefield and DOM command shell. It is intended to grow into a feature-complete, polished, playable desktop and mobile game UI, but the current implementation still lacks many final interaction, accessibility, rendering, content, and deployment features.
- There is no configurable audio authoring layer, configurable VFX authoring layer, production player save/load system, durable content database, or deployed application.
- Deterministic square, hexagon, and spiral generated map shapes are implemented, plus bounded custom-authored maps with session JSON import/export, a local-dev project JSON catalog, and local-dev Campaign map overwrites. Campaign v1 has localStorage progress and checked-in placeholder level map files, but there is no account sync, cloud save, save-slot UI, production map browser, seeded terrain, live generated-map regeneration, terrain-cost system, multiple entrances, or multiple goals. The initial tower set includes basic, laser, missile, and boost towers with five-level upgrades plus cheap buildable walls that convert into those regular towers, but there are no sidegrades, super towers, neighbor-combination tower synergies, inherited tower traits, status effects beyond shields, tower synergies beyond boost fire-rate support, tower move command, or complete balance model. The initial enemy set includes five enemy types and stackable support shields, but there are no flying enemies, armor damage types, poison, slows, stuns, or final balance tuning. Current non-map gameplay content definitions are TypeScript records, not editable external data files.
- Scenario definitions are TypeScript-only helper objects; there is no data-file scenario format, replay viewer, or saved replay artifact.
- The simulation is built for deterministic local execution, not multiplayer networking or authoritative server deployment.
- `SimulationNotice` codes are not end-user copy. Frontend layers translate them into readable messages.
- The current pathfinding is unweighted BFS over axial hex neighbors. Terrain weights, flying enemies, and per-enemy movement rules are not implemented.
- The UI mockups workflow requires live Google Stitch credentials for generation: either `STITCH_API_KEY`, or `STITCH_ACCESS_TOKEN` with `GOOGLE_CLOUD_PROJECT`. Without credentials, contributors can still read the skill and run offline tooling tests, but they cannot generate live Stitch options. The workflow supports local reference files and folders in v1; it does not fetch live Stitch project or screen IDs.

## 6. Non-Goals

EDHB is working toward a feature-complete, polished, playable browser tower-defense game for desktop and mobile. The current prototype is intentionally incomplete while the simulation, generated maps, custom-authored maps, campaign progression, authored waves, and Pixi UI mature. Production content pipelines, player-facing persisted libraries, complete balance, and production deployment remain later roadmap concerns.

## 7. Relationship To Other Control Documents

- `README.md` explains setup, commands, and the current package shape.
- `ROADMAP.md` captures future product direction.
- `DESIGN.md` captures future visual and interaction language.
- `ARCHITECTURE.md` captures code boundaries and invariants.
- `CODESTYLE.md` captures code formatting, file-size, naming, commenting, and code-file documentation standards.
- `PLANS.md` explains how ExecPlans must be written and maintained.
- `AGENTS.md` explains repository-specific guidance for coding agents.

When current behavior changes, update this file in the same change.

## 8. Open Questions

- What does `EDHB` stand for in product-facing copy?
- How rich should the TypeScript scenario suite and first content set be before expanding the frontend?
- What frontend controls and debug views should be added after the hybrid command shell?

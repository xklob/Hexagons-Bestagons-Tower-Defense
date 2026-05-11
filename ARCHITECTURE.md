# Architecture: EDHB

This document maps the stable structure of EDHB and the boundaries contributors should preserve.

## System Overview

EDHB is a TypeScript prototype for a 2D hex tower-defense game. The codebase is organized around an authoritative backend simulation, immutable snapshots that callers can inspect, and a browser frontend that renders the battlefield in Pixi.js while rendering commands in the DOM.

External callers enqueue commands. The backend simulation consumes those commands at tick boundaries, mutates `GameState`, and produces `RunSnapshot` for tests, scenario tooling, and frontend rendering.

## Codemap

- `src/index.ts` - Public package exports for backend simulation APIs.
- `src/backend/game/RunController.ts` - Public command, command-flush, tick, and snapshot API.
- `src/backend/game/content.ts` - Typed player, twenty-wave run, regular tower, wall, enemy, projectile, and shared board-scale content definitions.
- `src/backend/game/campaign.ts` - Compiled twenty-level Campaign metadata, per-level wave generation, and campaign game-state factory.
- `src/backend/game/authoredMaps.ts` - Public authored-map definitions, validation, JSON parsing/stringifying, and authored board construction.
- `src/backend/game/mapGeneration.ts` - Public generated-map settings, radius validation, deterministic square/hexagon/spiral board construction, and default map settings.
- `src/backend/game/createDefaultGameState.ts` - Generated or authored board, player, wave-sequence metadata, and initial state construction.
- `src/backend/game/types.ts` - Shared command, state, entity, tower attack, projectile, combat-effect, notice, and snapshot types.
- `src/backend/game/enemyShields.ts` - Shared enemy shield helpers used by combat and snapshots for support-shield aggregation and damage absorption.
- `src/backend/game/combatEffectTypes.ts` - Shared short-lived combat-effect state and snapshot types for laser beams, missile explosions, enemy death bursts, and shield-break bursts.
- `src/backend/game/snapshot.ts` - Converts mutable state into read-only snapshot data.
- `src/backend/game/towerTargeting.ts` - Supported tower target modes, default targeting-state construction, and targeting-state cloning.
- `src/backend/game/towerStats.ts` - Shared placed-tower stat helpers used by combat and snapshots, including boost-adjusted fire rate and level-based upgrade stats.
- `src/backend/game/scenario.ts` - Public scenario runner for scheduled commands, trace frames, and final snapshots.
- `src/backend/simulation/Simulation.ts` - Ordered tick orchestration that delegates to focused simulation system modules.
- `src/backend/simulation/towerCommands.ts` - Tower build, wall conversion, sell, upgrade, targeting command dispatch, economy, board-occupancy, and active-enemy reroute command handling.
- `src/backend/simulation/enemyMovement.ts` - Per-tick enemy route movement and leak damage.
- `src/backend/simulation/combat.ts` - Tower cooldowns, projectile creation, projectile movement, projectile collision, damage, rewards, combat-effect aging, and entity cleanup.
- `src/backend/simulation/projectileAiming.ts` - Route-aware initial aim calculation for bullet launches and missile launch direction before homing steering begins.
- `src/backend/simulation/projectileSteering.ts` - Per-tick homing missile target retention, closest-target re-acquisition, targetless loiter rotation, and velocity steering before projectile movement.
- `src/backend/simulation/targeting.ts` - Active enemy filtering and target selection for each placed attacking tower's targeting mode, including board-wide laser targeting.
- `src/backend/simulation/entities.ts` - Shared active-enemy checks and deterministic entity id allocation.
- `src/backend/simulation/notices.ts` - Shared structured simulation notice construction.
- `src/backend/simulation/runStatus.ts` - Coarse win/loss lifecycle updates after ordered systems complete.
- `src/backend/simulation/supportShields.ts` - Support enemy aura stack creation and expired support-stack pruning.
- `src/backend/simulation/waves.ts` - Wave-sequence start, countdown, spawning, and auto-advance helpers.
- `src/backend/simulation/pathing.ts` - Axial hex-grid BFS pathfinding.
- `src/backend/simulation/collision.ts` - Swept segment-against-circle collision helper.
- `src/backend/simulation/constants.ts` - Simulation tick constants.
- `src/backend/math/` - Small vector and hex-coordinate helpers.
- `src/frontend/main.ts` - Thin browser startup entry point that initializes Pixi inside the DOM battlefield region and hands the shell and setup-hub roots to the frontend app coordinator.
- `src/frontend/gameApp.ts` - Frontend coordinator that owns the browser `RunController`, setup/gameplay screen state, campaign start/completion/rerun routing, fixed-step ticker, canvas pointer routing, selected tile/tower state, setup-controller wiring, and Pixi/DOM renderer calls.
- `src/frontend/audioController.ts` - Snapshot-driven procedural combat-audio controller that generates short local sounds, de-duplicates projectile/effect ids, owns browser audio unlock and mute state, and plays through `@pixi/sound` without mutating gameplay.
- `src/frontend/boardRenderer.ts` - Pixi board renderer for cells, paths, selection highlights, towers, finite tower ranges, enemy bodies, enemy shield bars, support aura rings, projectiles, and board-clipped combat effects.
- `src/frontend/particleEffectRenderer.ts` - Pixi particle renderer that turns snapshot combat effects into deterministic `ParticleContainer` bursts without mutating gameplay state.
- `src/frontend/setupHub.ts` - DOM setup-hub renderer that owns the centered first-screen menu, Campaign panel entry, generated settings panel with snapshot-backed map preview, authored-map panel, editor panel, and setup utility actions before gameplay starts.
- `src/frontend/campaignController.ts`, `src/frontend/campaignClient.ts`, and `src/frontend/campaignProgress.ts` - Browser-local Campaign catalog loading, authored-map validation, level-card view state, campaign run creation, and localStorage progress.
- `src/frontend/campaignMapEditorActions.ts` - Browser setup action bridge that opens Campaign maps in the editor and saves Campaign-sourced drafts through `CampaignController`.
- `src/frontend/campaignLevelSelect.ts` - Repeated Campaign level-card DOM renderer used by the setup hub.
- `src/frontend/commandShell.ts` - DOM gameplay command-shell renderer that owns top rail, right detail rail with desktop build/target/intel tabs, bottom build tray, mobile command panel, and mobile tabs while routing button intent through typed callbacks.
- `src/frontend/commandShellElements.ts` - DOM element, label, and parser helpers for command-shell controls.
- `src/frontend/gameplayCommandActions.ts` - Active-run DOM command callback adapter for build, upgrade, sell, wall conversion, tower choice, and target-mode actions.
- `src/frontend/commandShellState.ts` - Snapshot-to-view-model transform for setup hub and command-shell status, terminal overlays, selected tile/tower details, tower cards, setup state, and target modes.
- `src/frontend/commandShellFormatters.ts` - Pure player-facing copy and stat formatting helpers used by the command shell.
- `src/frontend/testBridge.ts` - Read-only Playwright bridge registered only with `?edhbTest=1` so tests can inspect snapshots and translate Pixi canvas tile ids into click coordinates without mutating game state.
- `src/frontend/setupController.ts` - Frontend-only generated/authored/edit setup state, project/session authored-map catalog state, editor draft state, setup validation, and setup-to-game-state creation through public backend factories.
- `src/frontend/setupAppActions.ts` - App-level adapter from setup-controller actions to notices, preview rebuilds, and redraws.
- `src/frontend/projectMapClient.ts` - Browser client and response parsers for static project-authored map loading plus local Vite save/delete API calls.
- `src/frontend/mapPreview.ts`, `src/frontend/frontendTestState.ts`, `src/frontend/*Catalog.ts`, `src/frontend/editorDraft.ts`, `src/frontend/selection.ts`, `src/frontend/gameSpeed.ts`, `src/frontend/towerGlyph.ts`, `src/frontend/dom.ts`, and `src/frontend/lib.ts` - Small frontend helper modules for map previews, test bridge coordinate transforms, catalog transforms, editor transforms, snapshot selection, playback speed options, DOM tower glyphs, DOM access, and hex drawing/pointer geometry.
- `src/projectAuthoredMapRoutes.ts` - Shared authored-map URL constants used by both the browser project-map client and the Vite-only local project save/delete API.
- `src/campaignLevelMapRoutes.ts` - Shared Campaign map URL constants used by the browser Campaign client and the Vite-only local Campaign map save API.
- `src/frontend/styles.css` - Browser CSS entrypoint that imports the split frontend stylesheets in cascade order.
- `src/frontend/styles/` - Focused CSS files for shared tokens/shell layout, setup panels, Campaign level select, gameplay command shell, terminal overlays, and responsive overrides.
- `assets/authored-maps/` - Checked-in project-authored map JSON files plus the browser-facing catalog index.
- `assets/campaign-levels/` - Checked-in Campaign level map JSON files plus the browser-facing campaign level index.
- `dev/projectAuthoredMapFiles.ts` - Local development helper for authored-map JSON slugging, validation, index maintenance, save, and delete operations.
- `dev/campaignLevelMapFiles.ts` - Local development helper for validating edited Campaign maps and writing only the compiled level's matching JSON file.
- `index.html` - Vite entry point for the browser frontend.
- `vite.config.ts` - Vite dev-server, local authored-map project API, and static frontend-build configuration.
- `tests/` - Vitest behavior and coverage checks for public flows and key internals, plus Playwright browser workflow coverage under `tests/e2e/`.
- `plans/` - Durable ExecPlans for substantial work.
- `scripts/stitch-mockups.mjs` and `scripts/stitch-mockups/` - Contributor tooling for Google Stitch UI mockup generation, local reference artifact copying, reference style extraction, and plan-scoped mockup indexes.
- `.agents/skills/` - Repo-local agent workflow skills for browser automation discovery, screenshot UX review, clarification, ExecPlan pressure-testing, and pre-implementation UI mockup generation; these guide contributors and do not participate in runtime gameplay.
- `CODESTYLE.md` - Code formatting, file-size, naming, commenting, and code-file documentation standards.

## Main Flows

### Command to Snapshot

1. A caller creates a run from the default generated map, a generated settings object, an authored map definition, a campaign level plus authored map, or a custom `GameState` passed into `RunController`.
2. A caller enqueues a `GameCommand` with `RunController.enqueueCommand`.
3. `RunController.applyQueuedCommands` can drain commands, apply command validation and mutation, and rebuild a snapshot without advancing autonomous systems or time.
4. `RunController.tick` drains queued commands and calls `Simulation.tick` for a full simulation step.
5. `Simulation` applies commands, delegates focused system modules in a fixed order, and mutates `GameState`.
6. `RunController` rebuilds a `RunSnapshot`.
7. The caller reads `RunController.getSnapshot()`.

### Map Creation

1. Generated map settings name a shape and radius.
2. `src/backend/game/mapGeneration.ts` normalizes settings, validates the shape-specific radius, and creates a generated `BoardState`.
3. Square maps use inclusive axial q/r ranges. Hexagon maps use all coordinates within axial hex distance. Spiral maps start from a true hexagon and remove an interior spiral wall so the remaining board winds from an outside entrance to center goal `0,0`.
4. Authored map definitions name an id, label, entrance, goal, and present tile coordinates. `src/backend/game/authoredMaps.ts` validates bounds, duplicate tiles, endpoints, and route existence, then creates an authored `BoardState`.
5. `src/backend/game/createDefaultGameState.ts` computes the initial entrance-to-goal path with `findPath` for both generated and authored boards.
6. `RunSnapshot.board.mapSource` identifies generated or authored source. `RunSnapshot.board.mapSettings` copies generated settings when applicable and is `null` for authored maps.

### Frontend Interaction

1. `src/frontend/main.ts` initializes Pixi inside the DOM battlefield region and creates `FrontendGameApp` from `src/frontend/gameApp.ts` with separate gameplay-shell and setup-hub DOM roots.
2. `FrontendGameApp` starts on the setup screen from public generated-map defaults and creates a preview `RunController` through the public package barrel.
3. During initialization, `SetupController` loads project-authored maps and `CampaignController` loads `assets/campaign-levels/index.json` plus the listed campaign map files. Campaign maps are validated through the authored-map parser before level cards or campaign runs are created. `CampaignController` also probes the local-dev Campaign map save capability so static builds can stay read-only.
4. Before the first start, `SetupHub` renders the simple main menu plus secondary Campaign, settings, authored-map, and editor panels. The generated settings panel pairs shape/radius controls with a DOM/SVG map preview drawn from the latest `RunSnapshot.board`, so it shows the same generated board that Start Game will use without importing map-generation internals. `CampaignLevelSelect` renders repeated level cards from `CampaignController` view state, with separate start and edit actions. `SetupController` tracks whether normal setup controls choose generated settings, select a project-authored or session-imported authored map, edit a generic authored map draft, or edit a Campaign-sourced map draft. Changing a valid normal setup source recreates preview state through `createGameState` or `createGameStateFromAuthoredMap`.
5. The editor's add, erase, entrance, goal, and buildability tools update frontend draft authoring data only; pure editor transforms live in `src/frontend/editorDraft.ts`, while validation and playable board creation still go through public backend authored-map helpers.
6. `ProjectMapClient` loads project-authored maps from `assets/authored-maps/index.json` and the listed map files. If the static catalog is unavailable, the authored catalog stays empty and the editor uses a minimal local draft so the frontend still opens.
7. Copy JSON serializes the selected authored map or editor draft. Import JSON parses and validates pasted JSON, then adds it to an in-memory session catalog.
8. Save to Project prompts for a map name, sends the current valid authored map to the Vite-only `__edhb` API, and writes one map JSON file plus the project index under `assets/authored-maps/`. Delete removes selected project-authored maps through that same local API. Edit Map on a Campaign level loads that level's map into the same setup editor. Save Campaign sends the validated Campaign-sourced editor draft through a separate Vite-only API that derives the target `assets/campaign-levels/level-NN.json` file from compiled Campaign metadata. Static frontend builds can read committed map files but cannot write project or Campaign files.
9. Pressing `Start Game` locks the selected generated or authored map for that browser session, creates the normal run state, switches to the gameplay screen, enqueues `startRun`, and advances through the public controller. Clicking an unlocked Campaign level creates a campaign run state from `createGameStateFromCampaignLevel`, switches to the same gameplay screen, enqueues `startRun`, and keeps campaign metadata in the snapshot.
10. When a campaign run transitions to `won`, `FrontendGameApp` asks `CampaignController` to mark that level complete and unlock the next level in localStorage. Resetting from gameplay unlocks normal setup and returns to the main-menu setup hub. Terminal overlay actions can retry the same setup or campaign run, return to the main menu, return a campaign run to level select, or start the next unlocked campaign level after a campaign win.
11. Pixi board input applies editor tools while the setup screen is open in edit mode and selects tiles during gameplay. Gameplay command-shell buttons route through `src/frontend/gameplayCommandActions.ts`, which enqueues `GameCommand` values such as `buildTower`, `convertWall`, `upgradeTower`, `sellTower`, and `setTowerTargetMode`. Double-clicking a valid empty board tile during gameplay asks `FrontendGameApp` to build a wall through the same `buildTower` command boundary.
12. `FrontendGameApp` advances the controller with `FIXED_DT` only while the browser is on the gameplay screen and active. The frontend speed selector scales browser frame accumulation before those fixed-step tick calls, so `0.5x`, `1x`, `2x`, and `4x` change playback cadence without changing backend tick duration or simulation rules. Paused commands still use `RunController.applyQueuedCommands()` so placement and economy can update without moving enemies, cooling towers, firing towers, or aging effects.
13. `BoardRenderer` redraws board cells, paths, towers, enemies, projectiles, combat effects, selected-tile highlights, and range previews from the latest `RunSnapshot`. Its particle renderer uses only `RunSnapshot.combatEffects` to draw missile explosion, enemy death, and shield-break bursts; those particles are visual feedback and do not drive simulation state.
14. `FrontendAudioController` consumes the latest `RunSnapshot` and plays generated combat sounds for newly observed projectile ids and combat-effect ids. It treats audio unlock and mute state as browser presentation state only; it never advances ticks, enqueues commands, or mutates `GameState`.
15. `CommandShellState` builds a presentation view model from the latest `RunSnapshot` plus frontend setup, campaign, selection, pause, playback-speed, and sound state. `SetupHub` renders setup panels from that model before gameplay starts. `CommandShell` renders the gameplay model into desktop and mobile DOM regions, including top-right pause/speed/sound/reset controls, terminal win/loss overlays, campaign level when applicable, tower cards with level-one tower SVG drawings, selected details, wall conversion options, target modes, status, desktop sidebar tabs, and implemented build/target/intel sections.
16. Human-facing notice text is created in frontend formatter helpers from structured `SimulationNotice` codes and setup validation errors.
17. During Playwright runs only, `src/frontend/testBridge.ts` can expose read-only snapshot state and tile screen coordinates when the URL contains `?edhbTest=1`. Tests still submit commands by clicking DOM controls and Pixi canvas tiles; the bridge must not mutate state or bypass `FrontendGameApp`.

### UI Mockup Selection

1. A contributor planning meaningful UI work invokes `.agents/skills/ui-mockups/SKILL.md` while authoring or refining an ExecPlan.
2. The skill instructs the contributor to read `DESIGN.md`, the active plan, and any relevant EDHB UI files or screenshot artifacts.
3. The contributor writes a feature prompt and, when applicable, supplies a local reference image, HTML/CSS file, or Google Stitch export bundle.
4. The contributor runs `npm run stitch:mockups` when `STITCH_API_KEY` or OAuth-based Stitch credentials are available. The script copies approved local reference artifacts, extracts style signals with Cheerio and css-tree, calls Google Stitch through `@google/stitch-sdk`, and writes option artifacts under `plans/<plan-stem>/mockups/`.
5. The contributor presents the generated options to the user, waits for a selected or hybrid direction, then records that decision in the plan before implementation begins.

### Wave Sequence

1. A `startRun` command moves the run out of setup and schedules the first authored wave from the run's own wave definition list.
2. `src/backend/simulation/waves.ts` advances the current wave timer during the ordered simulation tick using `GameState.waves`.
3. Wave 1 starts immediately; later waves wait for their authored delay after the previous wave has spawned and all active enemies have cleared.
4. Each wave contains ordered spawn groups. A group names one enemy type, count, and spawn interval. Shared content helpers triple authored spawn intervals before runs use them, so normal and Campaign waves keep the same wider enemy spacing rule. Groups spawn sequentially with no extra inter-group delay.
5. Each wave also carries an enemy durability multiplier. The first-pass content formula is the one-based wave number, so wave 1 is `1x`, wave 2 is `2x`, and wave 20 is `20x`.
6. Spawned enemies use the board path that is current at spawn time. At spawn time, `src/backend/simulation/waves.ts` applies the wave durability multiplier to enemy health, innate shield capacity, and support-shield grant strength, while speed, reward, leak damage, collision radius, and support aura radius stay at the enemy content values.
7. The run reaches `won` only after all authored waves are complete and no active enemies remain.

### Enemy Shields and Support Auras

1. Enemy stats come from `src/backend/game/content.ts`. The default enemy ids are `drone`, `fast`, `shielded`, `support`, and `boss`.
2. Shielded enemies and bosses can spawn with innate shield HP. Innate shield absorbs damage before health.
3. Support enemies have support-shield aura stats. During the ordered tick, after enemies move and before towers fire, `src/backend/simulation/supportShields.ts` creates missing support-target shield stacks for nearby eligible non-support enemies.
4. A support-target pair grants one stack. Multiple support enemies stack. A depleted stack does not recharge.
5. A stack is active only when its granting support is still active and the target is inside that support's current range. If the target leaves range, the stack is inactive but kept with its remaining HP. If it re-enters range, the remaining stack becomes active again.
6. `src/backend/simulation/combat.ts` captures active support ids at the start of damage application so a support killed by one damage packet still protects allies for the rest of that tick.
7. Damage consumes active support-bonus shield first, then innate shield, then health. If one damage packet starts while the target has active support-bonus shield or innate shield HP, the packet can deplete shield layers but any overflow stops before health. Later packets can damage health after all shields are gone.
8. When a shield pool is depleted by damage, combat records a short-lived shield-break effect before later cleanup phases run. After damage, rewards, and cleanup, expired support stacks are removed from surviving enemies.
9. `RunSnapshot.enemies` exposes innate shield HP, active support shield HP, and support aura radius so the Pixi renderer can draw bars and rings without importing gameplay content. `RunSnapshot.combatEffects` separately exposes shield-break bursts so the frontend can show depletion moments without duplicating shield rules.

### Build, Convert, Upgrade, Sell, and Reroute

1. A `buildTower` command names a tile.
2. The simulation previews that tile as blocked.
3. Pathfinding must find a route for future spawns from entrance to goal.
4. Every active enemy must also have a route from its current tile to the goal.
5. If all routes exist, the tower is committed and affected enemy routes are replaced.
6. If any route is impossible, the build is rejected with a `SimulationNotice`.
7. A `sellTower` command names a tile that should contain a placed tower.
8. Selling is rejected for invalid tiles, empty tiles, or terminal win/loss runs.
9. A valid sale refunds half of the tower's total invested cost rounded down, removes the tower, clears the tile's tower block, recomputes the future spawn path, and increments the board path version.
10. Active enemies reroute from their current tiles after the tower is removed. Already-fired projectiles and combat effects remain independent entities and are not removed with the sold tower.

### Wall Conversion

1. A `wall` is a tower type with `attack.kind: "wall"`, no targeting state, no damage, no range ring, and max level `1`.
2. A `convertWall` command names a placed wall by tower id and a regular target tower type.
3. The simulation rejects conversion for terminal runs, missing tower ids, non-wall towers, invalid targets such as `wall`, or insufficient money.
4. A valid conversion spends the target tower's base cost minus the wall's investment, changes that same tower record to the target type, applies level-one target stats, sets total investment to the target base cost, resets cooldown, and assigns default targeting for attacking towers or `null` for boost towers.
5. Conversion does not change board occupancy, `board.currentPath`, `board.pathVersion`, active enemy routes, already-fired projectiles, or existing combat effects because the wall already blocked the tile.
6. `TowerSnapshot.conversionOptions` exposes target type, cost, and affordability for each regular tower only on placed walls, so frontend controls do not duplicate conversion economy.

### Tower Upgrades

1. An `upgradeTower` command names a placed regular tower by tower id.
2. The simulation rejects the command for terminal runs, missing tower ids, max-level towers, or insufficient money.
3. A valid upgrade spends the next incremental cost, increases the tower's `level`, adds the cost to `totalInvested`, applies backend-derived stats, and sets `cooldownRemaining` to zero.
4. Upgrade stats come from `src/backend/game/towerStats.ts`. Attacking towers gain range, fire rate, and damage. Boost towers gain range and a stronger support multiplier while staying non-damaging. Walls remain max-level at level 1 and use `convertWall` rather than normal upgrade behavior.
5. Upgrades do not change board occupancy, future spawn paths, active enemy routes, already-fired projectiles, or already-created combat effects.
6. `TowerSnapshot` exposes current level, max level, total investment, next upgrade cost, affordability, and next-upgrade preview values so the frontend can display upgrade decisions without copying gameplay formulas.

### Tower Targeting

1. New attacking towers receive default targeting from `src/backend/game/towerTargeting.ts`; boost towers and walls store `targeting: null` because they do not attack.
2. The default mode is `farthestAlongPath`, which preserves the original behavior of selecting the in-range enemy with the highest route index.
3. The supported modes are farthest along path, earliest along path, nearest to tower, farthest from tower, weakest, and strongest.
4. Weakest and strongest compare current durability, defined as health plus innate shield HP plus active support-bonus shield HP from `src/backend/game/enemyShields.ts`.
5. `setTowerTargetMode` mutates only targeting state. It does not change board occupancy, routes, cooldowns, economy, projectiles, or combat effects.
6. During combat, `src/backend/simulation/targeting.ts` filters active in-range enemies and returns the first candidate that wins the active targeting comparison. Equal scores preserve enemy array order for deterministic ties.
7. `TowerSnapshot.targeting` exposes a copy of the placed tower's targeting state so frontend controls can display and change targeting through the target-mode selector without reading mutable simulation state.

### Projectile Steering and Collision

1. A basic or missile tower selects an enemy through the normal targeting system.
2. `src/backend/simulation/projectileAiming.ts` walks that enemy's current route and chooses the earliest future route position where the fixed-speed projectile can meet the target before projectile lifetime expires.
3. If no valid intercept exists, the tower falls back to aiming at the target's current position so firing remains deterministic.
4. The tower creates a free projectile with position, velocity, radius, damage, lifetime, projectile kind, and missile-only steering fields. Bullets store `targetEnemyId: null` and `turnRate: null`; missiles store the selected enemy id and missile turn rate.
5. During each ordered tick, `Simulation.tick` runs `src/backend/simulation/projectileSteering.ts` after enemy movement, support shield updates, tower cooldown updates, and combat-effect aging, but before ready towers fire and before projectile movement.
6. Existing live missiles keep their stored target while that enemy is active. If the stored target is dead, leaked, missing, or otherwise inactive, the steering system chooses the closest active enemy to the missile, preserving enemy array order for deterministic ties.
7. If no active target exists, the missile clears `targetEnemyId` and rotates its current velocity clockwise by its maximum turn amount so it keeps moving in a deterministic loiter instead of flying straight away.
8. Steering preserves projectile speed magnitude and mutates only missile `velocity` and `targetEnemyId`. It does not move projectiles, apply damage, create effects, alter towers, alter enemies, alter commands, or perform cleanup.
9. New missiles created later in the same tick keep their route-aware launch velocity for their first movement step, then begin steering on later ticks.
10. Collision checks each projectile movement segment against active enemy collision circles.
11. The earliest intersected enemy receives direct bullet damage or triggers a missile splash around the hit point. Non-missile impacts record a short-lived `projectileImpact` effect before damage is queued so renderers and audio can observe the hit without inferring from projectile cleanup. Missile splash records a short-lived explosion effect for renderers and audio before splash damage is queued.

### Laser and Boost Towers

1. A laser tower selects an active enemy in range and builds a beam segment from the tower through that target out to tower range.
2. Every active enemy whose collision circle intersects the beam segment receives damage in the same ordered damage queue used by projectile hits.
3. The laser attack also creates a short-lived combat-effect record for frontend rendering. Enemy deaths caused by any damage source create separate death-burst effects during damage application before dead enemies are removed.
4. A boost tower does not select enemies or deal damage.
5. When a nearby non-boost tower fires, the simulation checks in-range boost towers and applies the strongest fire-rate multiplier to the cooldown reset. Boosts do not stack and do not change already-running cooldowns.
6. The same boost-adjusted fire-rate helper feeds placed tower snapshots and upgrade previews so the frontend can show current and next actual fire rate without reimplementing boost rules.

### Scenario Replay

1. A caller defines a named scenario with a tick count and scheduled `GameCommand` values.
2. `runScenario` validates the tick count and command schedule.
3. For each tick, it enqueues commands scheduled for that tick in definition order.
4. It advances `RunController` once and records a compact trace frame from the latest `RunSnapshot`.
5. It returns the trace and final snapshot without exposing mutable `GameState`.

## Architectural Invariants

- The backend simulation is authoritative. Rendering, UI, and tests must not be required for game rules to run.
- Only simulation systems mutate `GameState`.
- External callers submit commands and read snapshots.
- No event bus, entity callback chain, or UI callback should drive authoritative simulation behavior.
- Human-facing UI strings do not belong in simulation state. The simulation emits structured `SimulationNotice` codes.
- Frontend code may translate notice codes, draw snapshots, and enqueue commands, but it must not mutate `GameState` directly.
- Frontend code should not copy gameplay constants such as tile radius, tower cost, tower level, upgrade cost, tower range, tower damage, projectile stats, missile turn rate, laser width, missile splash radius, boost multiplier, enemy health, enemy shields, support aura radius, or projectile radius. Render-relevant values belong in snapshots.
- Pathfinding must actually compute routes used by enemies; routes are not cosmetic.
- Projectiles are free objects and collision is based on their movement through space, not instant-hit damage.
- Tests should prefer public `RunController` behavior unless a low-level algorithm such as collision or pathfinding needs direct coverage.

## Boundaries & External Dependencies

The backend runtime dependency is TypeScript output running on modern Node or a JavaScript host. The browser frontend adds `pixi.js` as its runtime rendering dependency, `@pixi/sound` as its runtime audio playback dependency, and standard DOM APIs for command controls. Vite, Vitest, Vitest's V8 coverage provider, Playwright, Happy DOM, TypeScript, `@google/stitch-sdk`, Cheerio, and css-tree are development dependencies. The authored-map project save/delete API exists only inside the local Vite dev server; it is not a production persistence layer or gameplay server. Repo-local skills under `.agents/skills/` and scripts under `scripts/` are contributor tooling, not application dependencies; they define how agents should challenge ExecPlan scope, capture browser evidence, review screenshots, and generate pre-implementation UI mockups without changing the runtime architecture.

Frontend code should depend on public commands and snapshots. It should not import mutable simulation state or reach into systems to drive gameplay. Audio follows the same rule: sound triggers come from `RunSnapshot.projectiles` and `RunSnapshot.combatEffects`, not from callbacks inside simulation systems. Direct imports from `src/backend/simulation` are reserved for focused tests or future backend refactors.

## Cross-Cutting Concerns

### Determinism

Given the same initial state, command sequence, and tick count, EDHB should produce the same snapshots. Random generation is not part of the current implementation.

### Performance

The current implementation favors clarity while avoiding known bad patterns: it does not pathfind every tick, and projectile collision uses swept checks to avoid tunneling. Spatial indexing and object pooling are future optimizations, not current architecture.

### Configuration

Default gameplay content is centralized in TypeScript records. `src/backend/game/content.ts` owns player, default mixed waves, wave durability multipliers, regular tower, wall, enemy, shield, support aura, projectile, laser, missile, boost, and shared board-scale values. Each `GameState` owns the wave list used by that run. `src/backend/game/campaign.ts` owns compiled Campaign metadata, simple per-level wave ramps, shared wave durability multipliers, and the campaign game-state factory. `src/backend/game/towerTargeting.ts` owns supported target modes and default targeting state. `src/backend/game/mapGeneration.ts` owns generated map settings and board topology. `src/backend/game/authoredMaps.ts` owns custom-authored map definitions, validation, JSON parsing/stringifying, and authored board topology. `assets/authored-maps/` owns the browser-visible checked-in project map catalog, `assets/campaign-levels/` owns the browser-visible campaign map catalog, `src/projectAuthoredMapRoutes.ts` owns the shared browser/dev URLs for the project-authored map catalog, `dev/projectAuthoredMapFiles.ts` owns local file/index writes for that catalog, `src/campaignLevelMapRoutes.ts` owns the shared browser/dev URLs for Campaign map saves, and `dev/campaignLevelMapFiles.ts` owns local Campaign map writes that are scoped to compiled level metadata. `src/backend/game/towerEconomy.ts` owns derived tower economy rules such as upgrade prices, wall conversion costs, and the half-investment sell refund. `src/backend/game/towerStats.ts` owns derived placed-tower stat helpers such as upgrade levels, upgraded damage/range/fire-rate values, upgraded boost multipliers, wall max-level behavior, and boost-adjusted fire rate. `src/backend/simulation/projectileAiming.ts` owns deterministic route-aware lead math for bullet launches and missile launch direction. `src/backend/simulation/projectileSteering.ts` owns deterministic homing missile velocity updates after launch. `src/backend/game/enemyShields.ts` owns derived support-shield aggregation shared by combat, targeting, and snapshots. The frontend receives render-relevant content through `RunSnapshot`, including `board.mapSource`, generated `board.mapSettings` when applicable, campaign metadata when applicable, `towerCatalog` entries, placed tower stats, placed tower targeting, placed tower upgrade previews, placed tower sell refunds, wall conversion options, scaled enemy shield stats, support aura radius, missile turn rate, projectile target ids, projectile snapshots, combat-effect snapshots, `wave.progressRatio`, and current/next wave composition counts; it does not query a backend service or import simulation internals for gameplay values. Frontend copy converts displayed tower distances and speeds from snapshot world units into board-relative display units where one hex diameter equals `10`, and converts missile turn rate from radians per second into degrees per second, without changing simulation values or Pixi drawing scale. Codex-specific defaults live in `.codex/config.toml`; do not use that file for application configuration. Campaign progress uses versioned browser localStorage and remains frontend-local. Stitch mockup generation reads `STITCH_API_KEY`, or `STITCH_ACCESS_TOKEN` with `GOOGLE_CLOUD_PROJECT`, from the local environment. `.env.example` documents the variable names, but real credentials must stay untracked.

### Code Style And Comments

`CODESTYLE.md` owns formatting, file-size, naming, and commenting standards for code files. Update it when project-wide code conventions, file-size expectations, or required comment coverage changes.

## How To Extend The System Safely

To add a command, extend `GameCommand`, handle it at the start of `Simulation.tick`, expose only the resulting state through `RunSnapshot`, and add behavior tests. Commands that change board occupancy, such as building or selling towers, must keep `board.currentPath`, `board.pathVersion`, and active enemy routes synchronized with the changed board. Commands that only change tower stats or targeting, such as upgrades, wall conversion, and target-mode changes, should not reroute enemies or touch board pathing.

Tower-related command behavior currently lives in `src/backend/simulation/towerCommands.ts`; use that module for build, wall conversion, sell, upgrade, targeting, economy, and reroute command changes while keeping `Simulation.ts` focused on tick ordering.

To add a tower or enemy type, add typed definitions first, route behavior through existing ordered systems instead of callbacks, and expose any renderer-needed values through snapshots. Tower behavior should use explicit attack modes, target modes, or a similarly typed rule path, with target selection in `src/backend/simulation/targeting.ts` and attack/projectile behavior in `src/backend/simulation/combat.ts`; do not add entity-owned callbacks or frontend-driven damage logic. Enemy shield behavior should stay in the support-shield and combat systems, with snapshot fields added for any renderer-visible shield or aura values.

To add or tune default wave content, edit the typed wave definitions in `src/backend/game/content.ts`, including the wave durability multiplier when difficulty should change. To add or tune Campaign wave ramps, edit `src/backend/game/campaign.ts`. Keep sequencing behavior in `src/backend/simulation/waves.ts` and expose any frontend/debug fields through `RunSnapshot.wave`.

To add or tune generated maps, edit `src/backend/game/mapGeneration.ts`, preserve deterministic output for the same settings, validate radius and endpoint behavior in tests, and expose any frontend-needed setup state through public types or snapshots rather than private frontend constants.

To add or tune browser-visible project-authored maps, use the DOM `Save Project` and `Delete` controls through `npm run dev`, or edit `assets/authored-maps/*.json` plus `assets/authored-maps/index.json` directly. Preserve one JSON file per map, filename-safe ids, index entries that match file names, and the existing authored-map validation rules. Do not add terrain costs, multiple entrances, multiple goals, or production persistence without an updated plan.

To add or tune Campaign maps, use `Edit Map` and `Save Campaign` through `npm run dev`, or edit `assets/campaign-levels/*.json` directly. Keep `assets/campaign-levels/index.json` in sync, preserve ids that match `src/backend/game/campaign.ts`, and keep Campaign maps out of `assets/authored-maps/index.json` unless a later product decision says Campaign maps should also appear in the normal authored-map browser.

To add scenario coverage, define scheduled commands for `runScenario` and assert against trace frames or final snapshots rather than importing mutable simulation state.

To add frontend code, build it around `RunController.enqueueCommand`, `RunController.applyQueuedCommands` when paused command application is needed, and `RunController.getSnapshot`. Keep `src/frontend/main.ts` as startup glue, keep Pixi drawing in renderer classes such as `BoardRenderer`, keep DOM command-shell rendering in command-shell modules, place frontend-only setup or browser IO state in focused controller/client classes, and place deterministic transforms in pure helper modules that can be covered by Vitest.

To plan a substantial frontend presentation change, create or continue the relevant ExecPlan, use `.agents/skills/ui-mockups/SKILL.md` when design direction is not already approved, run `npm run stitch:mockups` when credentials are available, save artifacts under `plans/<plan-stem>/mockups/`, and record the user's selected direction before editing UI code. This mockup workflow does not replace the after-implementation browser screenshot and screenshot UX review requirements.

## Open Questions

- When should TypeScript content definitions move to external data files?
- How far should the focused simulation system modules split as status effects, enemy behaviors, and larger combat rules grow?
- Which frontend controls and overlays should become durable tools instead of temporary frontend code?

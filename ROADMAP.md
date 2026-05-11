# Product Roadmap: EDHB

`ROADMAP.md` captures EDHB's intended direction. It may describe future capabilities that do not exist yet; `PRODUCT.md` remains the source of current product truth.

## 1. Product Vision

EDHB is intended to become the deterministic simulation foundation for a feature-complete, polished, playable 2D hex tower-defense game in the browser on desktop and mobile. In its mature form, it should let designers and developers add towers, enemies, waves, status effects, upgrades, pathing rules, and UI surfaces without making the core rules unpredictable.

The product should be worth choosing because the simulation is inspectable, replayable, and decoupled from rendering. Pixi.js is the first battlefield renderer, the command shell is DOM-based, and the first combat-audio pass is snapshot-driven, but the simulation must stay command-driven and ordered so UI, audio, and debug tools respond to snapshots instead of owning game rules.

## 2. Intended Users and End State

- Game designers should be able to express and validate tower-defense content through executable scenarios.
- Simulation developers should be able to extend systems without breaking determinism or leaking UI concerns into game rules.
- Frontend developers should use Pixi.js, DOM UI, stable snapshots, and command APIs to make rendering and input straightforward.

## 3. Strategic Principles

- Keep frontend work snapshot-driven now that Pixi.js owns the battlefield and DOM owns the command shell.
- Keep authoritative game rules tick-based, deterministic, and ordered.
- Let UI layers be event-driven locally only when they enqueue commands or consume snapshots.
- Prefer tested gameplay behavior over empty architectural scaffolding.
- Use structured data and stable codes at boundaries; translate them into presentation later.
- For substantial frontend presentation changes, choose a visual direction through mockups before implementation when the design is not already approved.

## 4. Current Phase

EDHB is in the simulation foundation plus generated-map, custom-authored-map, initial campaign progression, initial tower-diversity, buildable-wall, initial enemy-diversity, basic tower-upgrades, procedural combat-audio feedback, and hybrid browser frontend phase. The current goal is to harden the backend loop, map generation, authored map validation, campaign level progression, pathfinding, projectile, laser, missile, boost, wall conversion, shield, damage, economy, authored mixed-wave progression, upgrade balance, audio-trigger snapshots, and snapshot contracts while growing the Pixi battlefield plus DOM command shell into a playable, polished desktop and mobile experience without letting frontend code own game rules.

## 5. Near-Term Priorities

- Tune the initial tower set, buildable wall cost/conversion role, enemy set, basic upgrade ladder, shield mechanics, and mixed twenty-wave sequence into a more coherent first balance pass.
- Use the browser editor-backed Campaign map workflow to replace placeholder maps, then tune simple ramp waves into intentional level pacing and completion goals.
- Add status effects, sidegrades, super towers, neighbor-combination tower synergies, and richer upgrade branches through the same ordered tick pipeline.
- Improve generated and authored map pathing rules with explicit terrain, blocked-tile policy, route-cost tests, richer validation, and better map-shape tuning when the game needs them.
- Expand the TypeScript scenario suite so longer deterministic simulations catch balance or ordering regressions.
- Expand the hybrid frontend from its current Campaign level select, generated/authored map setup, custom map editor, tower picker, selected-tower controls, targeting controls, and responsive command shell toward richer selection tools, desktop/mobile interaction polish, and debug overlays that stay on the command/snapshot boundary.
- Use `.agents/skills/ui-mockups/SKILL.md` for meaningful UI additions, UI refactors, major responsive/layout changes, and design-direction choices so implementation starts from a selected mockup direction instead of an implicit layout guess.

## 6. Later Opportunities

- Feature-complete browser play loop, responsive desktop/mobile UX polish, richer animation, configurable or authored audio, and expanded VFX.
- Replay viewer or simulation debugger.
- Production-grade content authoring workflows beyond the current local-dev authored map editor and project JSON catalog.
- Data-file scenario, wave, tower, enemy, and content formats.
- Seeded map generation, player-facing persisted map libraries, and saved map slots.
- Production campaign save/load, campaign reset/slot management, and scenario serialization.
- Performance profiling with larger waves, more towers, and more projectiles.

## 7. Explicit Non-Priorities

- Replacing the Pixi.js battlefield renderer or DOM command-shell approach with another frontend, canvas, or game engine framework without a new decision.
- Multiplayer networking.
- Server deployment.
- Production deployment before the local playable browser experience is solid.
- A complete balance model before the core simulation rules are stable.
- Treating the current local-dev map editor and project save/delete flow as a production content pipeline.

## 8. Relationship To Other Control Documents

- `PRODUCT.md` describes current behavior.
- `README.md` describes setup and validation.
- `DESIGN.md` describes visual and interaction direction.
- `ARCHITECTURE.md` describes system structure and invariants.
- `CODESTYLE.md` describes code formatting, file-size, naming, commenting, and code-file documentation standards.
- `PLANS.md` defines ExecPlan requirements.
- `AGENTS.md` gives repository-specific contributor guidance.

## 9. Open Questions

- Should content and scenarios move to data files before or after the next simulation expansion?
- When should the checked-in authored map catalog grow terrain, metadata, or validation rules beyond present tiles and buildability?
- What minimum scenario coverage is required before richer UI work starts?
- Which Pixi debug overlays should become durable tools instead of temporary frontend code?

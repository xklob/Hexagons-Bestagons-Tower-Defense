# Product Roadmap: EDHB

`ROADMAP.md` captures EDHB's intended direction. It may describe future capabilities that do not exist yet; `PRODUCT.md` remains the source of current product truth.

## 1. Product Vision

EDHB is intended to become the deterministic simulation foundation for a 2D hex tower-defense game. In its mature form, it should let designers and developers add towers, enemies, waves, status effects, upgrades, pathing rules, and eventually UI surfaces without making the core rules unpredictable.

The product should be worth choosing because the simulation is inspectable, replayable, and decoupled from rendering. UI and audio can respond to snapshots later, while the simulation stays command-driven and ordered.

## 2. Intended Users and End State

- Game designers should be able to express and validate tower-defense content through executable scenarios.
- Simulation developers should be able to extend systems without breaking determinism or leaking UI concerns into game rules.
- Frontend developers should eventually receive stable snapshots and command APIs that make rendering and input straightforward.

## 3. Strategic Principles

- Build the simulation before choosing a frontend or rendering framework.
- Keep authoritative game rules tick-based, deterministic, and ordered.
- Let UI layers be event-driven locally only when they enqueue commands or consume snapshots.
- Prefer tested gameplay behavior over empty architectural scaffolding.
- Use structured data and stable codes at boundaries; translate them into presentation later.

## 4. Current Phase

EDHB is in the simulation foundation phase. The current goal is to harden the headless loop, pathfinding, projectile, damage, economy, and snapshot contracts before expanding content or building UI.

## 5. Near-Term Priorities

- Expand content definitions for multiple tower types, enemy types, and wave shapes.
- Add status effects and upgrade rules through the same ordered tick pipeline.
- Improve pathing rules with explicit terrain, blocked-tile policy, and route-cost tests when the game needs them.
- Expand the TypeScript scenario suite so longer deterministic simulations catch balance or ordering regressions.
- Define the future renderer contract after the simulation snapshot shape stabilizes.

## 6. Later Opportunities

- Browser UI and rendering layer.
- Replay viewer or simulation debugger.
- Content authoring workflows.
- Data-file scenario and content formats.
- Save/load and scenario serialization.
- Performance profiling with larger waves, more towers, and more projectiles.

## 7. Explicit Non-Priorities

- Choosing a frontend, canvas, or game engine framework in the current roadmap window.
- Multiplayer networking.
- Server deployment.
- Visual polish, animation, audio, or VFX.
- A complete balance model before the core simulation rules are stable.

## 8. Relationship To Other Control Documents

- `PRODUCT.md` describes current behavior.
- `README.md` describes setup and validation.
- `DESIGN.md` describes visual and interaction direction.
- `ARCHITECTURE.md` describes system structure and invariants.
- `PLANS.md` defines ExecPlan requirements.
- `AGENTS.md` gives repository-specific contributor guidance.

## 9. Open Questions

- Which frontend/rendering stack should eventually consume snapshots?
- Should content and scenarios move to data files before or after the next simulation expansion?
- What minimum scenario coverage is required before UI work starts?

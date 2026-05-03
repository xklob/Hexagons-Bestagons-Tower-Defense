# Design System: EDHB

EDHB now has a small Pixi.js starter interface. This document records durable design direction so frontend work can align with the simulation instead of inventing a visual language from scratch.

## 1. Visual Theme & Atmosphere

The EDHB interface should feel tactical, readable, and work-focused. The player should immediately understand board state, enemy routes, tower coverage, projectile motion, resources, and wave pressure.

The interface should feel like a precise strategy tool rather than a decorative landing page. It can use energy and motion for game feedback, but the main screen should prioritize scanability and quick decisions.

It should never feel like a marketing page, a toy dashboard, or a UI where effects obscure game state.

## 2. Color Palette & Roles

The exact palette is still provisional. The Pixi starter should use these semantic roles and keep them easy to replace as the visual system matures:

### Foundation

- **Field dark** (`#111827`) - Primary game-field background.
- **Panel ink** (`#18202f`) - UI panels and overlays.
- **Grid line** (`#344054`) - Hex borders, range rings, and subtle structure.

### Accent & Interactive

- **Command teal** (`#2dd4bf`) - Primary action and valid placement feedback.
- **Threat red** (`#f43f5e`) - Enemy pressure, leaks, errors, and invalid placement.
- **Projectile amber** (`#f59e0b`) - Bullets, hit flashes, and reward moments.

### Typography & Structure

- **Text high** (`#f8fafc`) - Primary UI text.
- **Text muted** (`#94a3b8`) - Secondary labels and metadata.
- **Path blue** (`#60a5fa`) - Route preview and path debugging.

## 3. Typography Rules

- **Primary font family:** system UI sans-serif.
- **Secondary font family:** none for now.
- **Display text:** reserved for menus or summary screens, not dense simulation panels.
- **Headings:** compact, medium-weight labels for panels.
- **Body text:** concise and functional.
- **Labels / metadata:** small, legible, and sentence case.
- **Monospace / data text:** use for tick counts, entity ids, scenario debug output, and numeric traces.

## 4. Component Stylings

### Board and Simulation Views

The hex board is the primary visual object. Routes, blocked tiles, tower ranges, enemy health, and projectile motion should be visible without opening secondary panels.

The current Pixi starter should remain board-first: the canvas gets the full visible application surface, and compact HUD panels sit inside that canvas. The starter should not become a marketing page or a decorative dashboard.

### Buttons

Controls should use compact canvas buttons for build, pause, wave, reset, and debug commands. Disabled and invalid states must be visually distinct. The current starter uses `@pixi/ui` controls backed by simple generated Pixi graphics rather than bitmap art assets.

### Cards / Containers

Use cards only for repeated items, modals, or focused tools. Avoid card-in-card layouts. Simulation panels should be dense but organized.

### Data Display

Snapshot/debug views should show current tick when needed, health, money, wave state, wave percentage, selected tile, tower catalog stats, notices, and pathing status in restrained canvas panels.

## 5. Layout Principles

The default gameplay layout should be board-first. Supporting panels should preserve board visibility and avoid hiding active routes or enemies. Desktop can use side panels; smaller layouts should collapse controls around the board without turning the board into a tiny preview.

## 6. Motion & Interaction Notes

Motion should be crisp and readable. Projectile and enemy movement should communicate simulation state, not hide it. Invalid builds should produce immediate feedback based on `SimulationNotice` codes from the simulation.

## 7. Prompting Notes

### Reusable Descriptions

- "Tactical hex tower-defense interface with readable routes and compact controls."
- "Board-first strategy UI with restrained panels and clear simulation feedback."
- "Snapshot-driven game UI where rendering reflects authoritative simulation state."

### Anti-Patterns

- Avoid decorative landing-page composition for the playable surface.
- Avoid visual effects that obscure pathing, projectiles, health, or resources.
- Avoid placing human-facing message strings in the simulation core.

## 8. Open Questions

- How much debug UI should ship with the first frontend beyond the starter readout?
- Which board interactions should become durable controls rather than temporary starter shortcuts?
- What final product name should replace the working title if EDHB is expanded?

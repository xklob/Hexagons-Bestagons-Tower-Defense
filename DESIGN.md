# Design System: EDHB

EDHB now has a hybrid browser interface: Pixi.js renders the battlefield and the DOM renders the command shell. This document records durable design direction so frontend work can align with the simulation instead of inventing a visual language from scratch.

## 1. Visual Theme & Atmosphere

The EDHB interface should feel tactical, readable, and work-focused. The player should immediately understand board state, enemy routes, tower coverage, projectile motion, resources, and wave pressure.

The interface should feel like a precise strategy tool rather than a decorative landing page. It can use energy and motion for game feedback, but the main screen should prioritize scanability and quick decisions.

It should never feel like a marketing page, a toy dashboard, or a UI where effects obscure game state.

## 2. Color Palette & Roles

The exact palette is still provisional. The browser frontend should use these semantic roles and keep them easy to replace as the visual system matures:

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

### UX Quality Bar

Every frontend or UI-facing change must include a UX quality pass before it is called complete. Treat this as a professional product-design review, not a quick visual smoke test. Use the local `review-ui-screenshots` skill after screenshot capture so the pass is systematic. It must inspect alignment, spacing, padding, visual hierarchy, readability, control affordance, disabled and active states, interaction feedback, and responsive behavior across desktop, narrow desktop or tablet, and mobile viewports.

Panels and controls should feel intentionally placed. Buttons must have visible breathing room inside their containing panel, and button groups should either be centered in their container or aligned to a clear layout rail with equal internal padding from the nearest panel edge. A button should not sit flush against a panel border, drift visually off-center in a footer, or crowd adjacent text. Repeated gaps should use named layout constants rather than one-off numbers.

Text should fit its container without overlap, clipping, or awkward wrapping. Numeric readouts should align consistently enough that scanning values feels deliberate. Empty space is acceptable when it preserves hierarchy, but it should read as intentional composition rather than unbalanced leftover area.

Before and after screenshots are review artifacts. For each UI change, compare the images directly and look for issues at the same level as a human product review: uneven padding, uncentered controls, cramped rows, inconsistent spacing between panels, weak disabled-state contrast, hidden affordances, or any interaction state that feels unfinished. Review the board, command panels, setup controls, tower/action panels, targeting controls, notices, and responsive rearrangements one region at a time. Fix issues of that caliber before final validation.

### Pre-Implementation Mockups

For substantial UI additions, UI refactors, major responsive/layout changes, or new design directions, use `.agents/skills/ui-mockups/SKILL.md` during planning before implementation begins. The mockup workflow creates selectable Google Stitch-backed options under `plans/<plan-stem>/mockups/` so the user can choose or combine a direction before code is written.

When a supplied sample is available, treat it as a style reference by default. The sample may be a local image, HTML/CSS file, or local Google Stitch export bundle. Copy approved reference artifacts into `plans/<plan-stem>/mockups/reference/` only after confirming they contain no secrets or restricted third-party material. Reference samples should guide palette, typography, spacing rhythm, density, radius, shadows, and component feel; they should not override EDHB's board-first information architecture unless the user explicitly asks for that.

Pre-implementation mockups are decision artifacts. They do not replace baseline screenshots, after screenshots, or the final `review-ui-screenshots` quality pass for implemented frontend-visible changes.

### Board and Simulation Views

The hex board is the primary visual object. Routes, blocked tiles, tower ranges, enemy health, and projectile motion should be visible without opening secondary panels.

Tower level indicators should stay compact and body-bound. The current branch uses a minimal neon retro cyber style: regular tower bodies use dark board-colored interiors so outlines, glow, and level accents carry the visual weight, and regular tower core details use accent-colored nested hexagons instead of white circles. Basic towers use filled vertex hexes with inward echo nodes for higher levels, laser towers use armor fang plates, missile towers use nested corner shields, and boost towers use the same compact nested-corner fallback in gold with one visible layer per level until a distinct boost treatment is selected. These indicators should help board scanning without becoming large badges, text labels, or effects that compete with routes, enemies, projectiles, health bars, shield bars, range rings, or selected-tile feedback.

The current browser frontend should remain board-first and top-down. Pixi owns the battlefield canvas, while DOM controls frame or overlay that board. The pre-run screen should feel like a main menu: no top bar, sidebar, or bottom command chrome, just a centered stack of large rectangular setup buttons over a subdued map preview. Generated-map settings should pair controls with an equally weighted map preview on larger screens, then stack the controls and preview on smaller screens instead of squeezing either panel. Gameplay should use a board-first layout with a right detail rail and bottom build tray on desktop. Mobile should keep the board visible above a persistent bottom command panel and tab bar after the run starts. The game surface should not become a marketing page, decorative dashboard, isometric view, or 3D scene.

Terminal win/loss menus are modal overlays, not another command-shell tab. They should dim the whole game surface, keep the result and next actions centered, and use the same compact command-button language as the rest of gameplay. Campaign terminal overlays may add progression actions such as Next Level and Level Select, while normal runs should keep the action set focused on replay and main-menu navigation.

### Buttons

Controls should use large rectangular DOM buttons for first-screen start/settings/editor/authored-map choices, then compact DOM buttons for gameplay build, pause, wave, reset, targeting, and editor utility commands. Disabled and invalid states must be visually distinct. The current shell favors minimal sci-fi styling: thin borders, dark glassy panels, teal command accents, red danger states, compact uppercase metadata, and restrained motion.

Button groups must have enough internal padding from their containing panel to read as intentionally placed. On compact layouts, primary control groups should be centered horizontally unless a stronger layout rail exists. Footer actions such as Build Tower should be centered within the footer area, not merely pushed to the nearest edge. Label text must remain centered inside the button in every state.

### Selectors and Dense Controls

Use segmented controls, ranked lists, or similarly compact controls when a panel needs to expose several mutually exclusive choices. Do not fill a dense gameplay panel with many unrelated always-visible buttons when one focused group, current value, or intentional list communicates the choice more clearly.

Selected-tower UI should separate inspection from action when both cannot remain readable in one panel. Tower identity, level, upgrade preview, conversion choices, sell refund, and stat readouts belong in the selected info area; targeting controls, build, wall conversion, upgrade, and sell actions belong in focused command groups. Walls should read as blockers rather than attacking towers: no range ring, no target-mode controls, no fire-rate copy, and conversion buttons labeled with snapshot-backed costs. Mobile selected-tower dialogs should put primary actions before dense stats.

### Cards / Containers

Use cards only for repeated items, modals, or focused tools. Avoid card-in-card layouts. Simulation panels should be dense but organized.

Campaign level cards are a durable repeated-card use case. A level-select screen should keep the map preview, level number, lock/completion state, and action affordance inside one card, with no nested card frames. Desktop campaign grids should fit four cards per row when space allows; narrow layouts should step down to two columns, then one column on mobile. Locked cards should remain visible, clearly disabled, and darker than available cards so progression is understandable without making locked levels look broken. Completed states should be distinct from merely unlocked states without overpowering the primary playable action.

### Data Display

Snapshot/debug views should show current tick when needed, health, money, campaign level when applicable, wave state, wave percentage, selected tile, tower catalog stats, notices, and pathing status in restrained command panels.

Player-facing tower distance and speed readouts should be expressed in board-relative display units when the raw simulation scale would be hard to connect to the visible hex grid. The current command shell uses one hex diameter as `10` display units.

## 5. Layout Principles

The default setup layout should be simple and centered, with secondary setup panels appearing only after the user asks for settings, authored maps, or the editor. New Game Settings should keep the controls and generated-map preview centered as one composed unit so users can compare settings with their visual result. The default gameplay layout should be board-first. Supporting panels should preserve board visibility and avoid hiding active routes or enemies. Desktop can use side panels; smaller layouts should collapse controls around the board without turning the board into a tiny preview.

Use a consistent spacing rhythm. Adjacent command panels should have a deliberate gap. Internal panel padding should be large enough that text and controls do not feel attached to the border. When the layout changes at a breakpoint, verify that the new arrangement still respects the same visual rhythm instead of only avoiding hard overlap.

## 6. Motion & Interaction Notes

Motion and sound should be crisp and readable. Projectile and enemy movement should communicate simulation state, not hide it. Combat particles are allowed for missile detonations, enemy deaths, and shield breaks, but they should read as bright neon spark streaks flying outward from the event center, with white-hot cores and warm or semantic glow colors. They should still stay restrained enough to reinforce what happened without obscuring routes, health bars, shield bars, projectiles, resources, or command controls. Combat sounds should follow the same rule: short generated cues may reinforce Basic shots and impacts, Laser shots, Missile launches, and Missile explosions, but they should not compete with decision-making or imply rules that snapshots do not expose. Invalid builds should produce immediate feedback based on `SimulationNotice` codes from the simulation.

Double-clicking a valid empty board tile is a durable shortcut for auto-building a wall through the same backend command boundary as the Build button. Single-click selection must remain stable, editor-mode clicks must remain editor tools, and wall conversion controls should appear only after selecting a placed wall.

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

- How much debug UI should ship with the first frontend beyond the current command shell?
- Which board interactions should become durable controls rather than temporary shortcuts?
- What final product name should replace the working title if EDHB is expanded?

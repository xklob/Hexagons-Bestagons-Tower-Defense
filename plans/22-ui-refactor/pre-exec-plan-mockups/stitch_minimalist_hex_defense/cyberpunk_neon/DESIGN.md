---
name: Cyberpunk Neon
colors:
  surface: '#111225'
  surface-dim: '#111225'
  surface-bright: '#37374d'
  surface-container-lowest: '#0b0c1f'
  surface-container-low: '#191a2d'
  surface-container: '#1d1e32'
  surface-container-high: '#27283d'
  surface-container-highest: '#323348'
  on-surface: '#e1e0fb'
  on-surface-variant: '#dcbed4'
  inverse-surface: '#e1e0fb'
  inverse-on-surface: '#2e2f43'
  outline: '#a4899d'
  outline-variant: '#564052'
  surface-tint: '#ffabf3'
  primary: '#ffabf3'
  on-primary: '#5b005b'
  primary-container: '#ff00ff'
  on-primary-container: '#510051'
  inverse-primary: '#a900a9'
  secondary: '#ecffe3'
  on-secondary: '#003907'
  secondary-container: '#13ff43'
  on-secondary-container: '#007117'
  tertiary: '#00dbe9'
  on-tertiary: '#00363a'
  tertiary-container: '#00a1ab'
  on-tertiary-container: '#003033'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#ffd7f5'
  primary-fixed-dim: '#ffabf3'
  on-primary-fixed: '#380038'
  on-primary-fixed-variant: '#810081'
  secondary-fixed: '#72ff70'
  secondary-fixed-dim: '#00e639'
  on-secondary-fixed: '#002203'
  on-secondary-fixed-variant: '#00530e'
  tertiary-fixed: '#7df4ff'
  tertiary-fixed-dim: '#00dbe9'
  on-tertiary-fixed: '#002022'
  on-tertiary-fixed-variant: '#004f54'
  background: '#111225'
  on-background: '#e1e0fb'
  surface-variant: '#323348'
typography:
  headline-lg:
    fontFamily: Space Grotesk
    fontSize: 32px
    fontWeight: '700'
    lineHeight: '1.1'
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Space Grotesk
    fontSize: 24px
    fontWeight: '600'
    lineHeight: '1.2'
    letterSpacing: 0.05em
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.5'
    letterSpacing: 0em
  body-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '400'
    lineHeight: '1.4'
    letterSpacing: 0.01em
  label-caps:
    fontFamily: Space Grotesk
    fontSize: 11px
    fontWeight: '700'
    lineHeight: '1.2'
    letterSpacing: 0.15em
spacing:
  unit: 4px
  gutter: 16px
  margin: 20px
  container-padding: 12px
---

## Brand & Style

This design system is engineered for a high-stakes, digital underground atmosphere. It targets a demographic that appreciates technical precision and high-fidelity immersion. The aesthetic is a fusion of **Brutalism** and **Glassmorphism**, emphasizing hard edges, digital grids, and luminous overlays.

The UI should evoke a sense of "hacking the mainframe"—fast, responsive, and data-dense. Every interaction must feel intentional and high-energy, utilizing high-contrast visuals and simulated light emission to create a world where information is power.

## Colors

The palette is anchored by a deep, "hacker" blue background that provides the necessary void for neon elements to pop.

- **Primary (Electric Magenta):** Used for critical actions, player health, and high-priority notifications. It represents energy and urgency.
- **Secondary (Matrix Green):** Reserved for success states, credits/currency, and system-ready indicators.
- **Tertiary (Cyan/Data Blue):** Used for secondary technical readouts and informational overlays.
- **Surface Strategy:** Backgrounds should maintain the #0a0b1e base, with elevated surfaces using subtle variations of this hue with added transparency to allow for "glow bleed" from background elements.

## Typography

This design system utilizes a dual-font approach to balance technical character with readability. **Space Grotesk** is used for headings and navigational labels to provide a geometric, futuristic edge. All-caps styling is preferred for top-level headers to mimic military-grade HUDs.

**Inter** handles all body copy and data readouts. It provides the necessary clarity for complex game mechanics and item descriptions. For a more "terminal" feel in specific modules, Inter can be tracked out slightly or paired with a subtle scanline overlay.

## Layout & Spacing

The layout philosophy follows a strict **fluid grid** model optimized for mobile play. Given the game environment, a "Safe Zone" margin of 20px is maintained on all edges to account for various device bezels and notches.

A 4px base unit drives all spacing decisions, creating a tight, data-dense layout. UI elements are grouped in logical "modules" that snap to a 12-column grid. Components should feel packed but organized, mirroring the complexity of a futuristic cockpit.

## Elevation & Depth

Depth is conveyed through **light emission** rather than traditional shadows.
- **Backdrop Blurs:** Elevated panels use a 12px-20px backdrop blur to "frost" the background, creating a glass-like layering effect.
- **Inner Glows:** Instead of drop shadows, use 1px-2px inner borders (strokes) with 40-60% opacity of the primary or secondary neon colors to simulate light catching the edge of a glass pane.
- **Bloom:** Primary buttons and active states should feature an external glow (outer glow) using the component's hex color with a soft 8px-16px spread to simulate a neon physical presence.

## Shapes

The design system employs a **sharp, zero-radius** approach (0px). This reinforces the aggressive, technical nature of the cyberpunk aesthetic.

To add visual interest without rounding, use "clipped corners" (45-degree chamfers) on larger containers and primary action buttons. This structural geometry suggests hardware components and armor plating. Secondary decorative elements should use thin 1px lines and "bracket" corners to frame content.

## Components

- **Buttons:** Primary buttons feature a solid #ff00ff fill with black text and a high-intensity outer bloom. Secondary buttons are transparent with a 1px #00ff41 border and matching "Matrix green" text.
- **Chips/Badges:** Small, rectangular tags with #00f0ff (Cyan) borders used for category filtering or stat multipliers.
- **Lists:** Data rows separated by 1px dimmed blue lines (#1a1b3a). Every third row features a subtle horizontal scanline texture to maintain the "monitor" feel.
- **Input Fields:** Bottom-border only, using the secondary color. On focus, the border pulses and a vertical "pipe" cursor flickers.
- **Cards:** Semi-transparent containers with a subtle gradient (top-left to bottom-right) using the background color and a slightly lighter blue.
- **HUD Overlays:** Fixed position elements in the corners of the screen using "bracketed" corners to frame the game world.
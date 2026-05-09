# Tower Level Accent Mockup Prompt - Round 2

Create revised EDHB tower-level indicator mockups for a top-down hex tower-defense battlefield. The first round's angled marks felt too random and too similar across options, so this round should use clearer geometric systems and more varied ideas.

Required directions to mock up:

- Rounded-corner hex tower with angled vertex accents that increase in density as level rises.
- Hex tower with a second inner hex outline and level-dependent angled connector marks.
- Hex tower whose outline gets progressively brighter and more neon-glowing at higher levels.
- Fractal hex tower where each stage adds another level of zoom, with smaller hexagons centered at vertices of the previous fractal level.

Additional constraints:

- Add four more distinct body-bound ideas that are not pips, numeric text, or large badges.
- Show level 1, level 3, and level 5 for each option.
- Keep the EDHB visual language: dark tactical field, readable teal tower body, restrained blue/amber accents, compact marks that do not obscure route lines, enemies, projectiles, range rings, or selected-tile feedback.
- Favor shapes that can be implemented with Pixi `Graphics` paths, strokes, polygons, and filters in `src/frontend/towerRenderer.ts`.

The final artifact should help choose one implementable vector drawing direction before runtime code changes resume.

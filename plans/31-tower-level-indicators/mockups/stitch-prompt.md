# Tower Level Accent Mockup Prompt - Round 3

Create a third round of EDHB tower-level indicator mockups. The base tower design is now approved enough for further exploration: regular towers use a dark board-colored interior, an accent-colored outer hex outline, and an accent-colored nested hex core. Walls are out of scope for this mockup round.

This round should produce twelve options that stay close to the two preferred Round 2 directions:

- Fractal vertex hexes: recursive small hexes centered on or near tower vertices.
- Armor fang plates: compact corner plates, claws, caps, and braces attached to tower vertices.

Constraints:

- Show the level progression at levels 1, 3, and 5.
- Show the same candidate direction across current regular tower accent colors: Basic teal, Laser blue, Missile red, and Boost gold.
- Keep the accents compact and body-bound or nearly body-bound.
- Preserve the minimal neon retro cyber style.
- Avoid pips, numeric labels on the tower, large badges, text, and effects that would obscure route lines, enemies, projectiles, range rings, or selected-tile feedback.
- Favor shapes implementable with Pixi `Graphics` paths, strokes, polygons, and hex helper functions.

The final artifact should allow selecting different accent directions per tower type before `src/frontend/towerRenderer.ts` changes resume.

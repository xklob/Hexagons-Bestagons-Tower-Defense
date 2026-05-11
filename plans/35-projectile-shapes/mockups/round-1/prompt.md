# Missile Projectile Mockup Prompt

Create ten selectable missile projectile visual directions for EDHB's Pixi battlefield.

The projectile is a small top-down game glyph, not a full UI panel. It must remain readable while moving across a dark tactical hex board, rotate to its travel direction, and avoid hiding enemies, route lines, health bars, shield bars, or tower ranges.

Use the current EDHB visual language:

- dark tactical field;
- warm amber projectile energy;
- threat red missile identity;
- teal sensor or guidance accents only where useful;
- crisp geometry that can be implemented with Pixi `Graphics`;
- no bitmap asset pipeline for this first pass.

The options should progress from very simple to more complex:

1. a minimal pointed dart;
2. a simple capsule missile;
3. a thin needle missile;
4. a classic rocket silhouette;
5. a split-fin seeker;
6. a homing arrowhead;
7. an armored mini missile;
8. a two-stage missile;
9. a guided neon missile with restrained detail;
10. the most complex tactical missile that is still practical at gameplay scale.

Also note that Basic tower bullets should become about one third of their current visible diameter while preserving backend collision behavior unless the user explicitly requests gameplay-radius changes.

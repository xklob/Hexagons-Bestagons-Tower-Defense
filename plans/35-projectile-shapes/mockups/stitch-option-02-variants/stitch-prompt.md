Create UI mockup options for the requested EDHB feature.

Use the requested feature for layout, content, workflow, and information architecture.
Use any supplied reference only for visual language: palette, typography, spacing rhythm, corner radius, shadows, density, icon feel, and component treatment.
Do not clone the reference screen's layout or content unless the feature prompt explicitly asks for that.
Favor a tactical, readable, board-first strategy game interface over marketing-page composition.

## Feature Request
# Stitch Prompt: Option 2 Missile Projectile Variants

Create five additional visual variants of EDHB missile projectile mockup Option 2, "Stubby Capsule."

This is a small top-down moving projectile glyph for a Pixi.js hex tower-defense battlefield, not a full game UI screen. The goal is to explore compact rounded missile shapes that still read clearly as missiles instead of round bullets.

Keep the direction close to Option 2:

- short rounded capsule body;
- small nose or warhead point;
- tiny stabilizer fins;
- warm amber exhaust;
- threat-red missile body;
- optional small teal guidance sensor;
- readable at very small gameplay scale;
- no heavy particle cloud or large explosion;
- no photorealism, no 3D render, no isometric scene, no full HUD redesign.

The output should show the projectile shape on a dark tactical hex-board style background, with a small path/trail cue so its travel direction is obvious. Each variant should be implementation-friendly with simple vector geometry that can be recreated in Pixi `Graphics`.

Make the five variants distinct while staying in the stubby-capsule family:

1. soft capsule with minimal fins;
2. capsule with pointed nose cone;
3. capsule with split rear fins;
4. capsule with slightly armored side panels;
5. capsule with brighter guidance/sensor markings.

Do not change the Basic bullet design beyond noting that it should be rendered about one third of its current visible diameter in implementation.

## Reference Handling
A local html reference was supplied and copied into the plan mockups folder.

## Extracted Style Signals
Colors: #f8fafc, #11140f, #18202f, #101820, #586251, #343d34, #60a5fa, #2dd4bf, #f43f5e, #f59e0b, #94a3b8, rgba(45,212,191,0.08), rgba(244,63,94,0.12), rgba(148,163,184,0.22), rgba(45,212,191,0.32), rgba(16,24,32,0.82)
Font families: Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif
Corner radius: none detected
Shadows: none detected
Spacing: margin: 0; margin: 0 auto; padding: 24px; gap: 12px; padding-bottom: 20px; gap: 8px; padding: 6px 9px; padding: 16px 0 0; padding: 12px; gap: 16px; padding: 22px 0; gap: 10px; padding-top: 10px; padding-top: 14px

Generate polished, high-fidelity alternatives that are materially different from one another while staying consistent with these style signals.

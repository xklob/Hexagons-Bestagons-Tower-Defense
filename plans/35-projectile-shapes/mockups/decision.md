# Mockup Decision

Complete this before runtime implementation begins.

## Options Reviewed

Round 1:

- Option 01: Minimal Dart
- Option 02: Stubby Capsule
- Option 03: Needle Missile
- Option 04: Classic Rocket
- Option 05: Split-Fin Seeker
- Option 06: Homing Arrowhead
- Option 07: Armored Mini
- Option 08: Two-Stage Missile
- Option 09: Neon Guided
- Option 10: Tactical Complex

Round 2 hand-authored Option 02 variants:

- 2A: Soft Capsule
- 2B: Nose-Cone Capsule
- 2C: Micro-Fin Capsule
- 2D: Split-Fin Capsule
- 2E: Guidance Dot
- 2F: Amber Booster
- 2G: Side-Panel Capsule
- 2H: Double-Fin Stubby
- 2I: Compact Seeker
- 2J: Polished Capsule

Round 2 Stitch Option 02 variants:

- S1: Stitch option-01
- S2: Stitch option-02
- S3: Stitch option-03
- S4: Stitch option-04
- S5: Stitch option-05

## Selected Direction

- Selected option: 2A, Soft Capsule.
- Hybrid or edits requested: None. Use 2A as the implementation target.
- Notes to record in the ExecPlan Decision Log: The selected missile glyph should stay close to the quietest Option 02 capsule: a short rounded threat-red body, tiny amber rear fins/exhaust, no guidance dot, and minimal detail so it remains readable on mobile and in dense combat.

## Implementation Notes

- Keep Basic bullet shrink visual-only unless the user explicitly approves a backend collision-radius change.
- Rotate the Missile glyph to the projectile travel direction.
- Keep the glyph compact enough for mobile and dense combat.

# Campaign Level Select Mockup Prompt

Design a tactical campaign level-select screen for EDHB, a browser-based 2D hex tower-defense game.

The screen is reached from the existing main menu by clicking a new `Campaign` button. It should not feel like a marketing landing page. It should feel like a game menu for a precise, readable strategy game with dark tactical styling, compact controls, and clear progression state.

Required content:

- Title: Campaign.
- A return/back control to the main menu.
- Twenty levels named `Level 1` through `Level 20`.
- Desktop layout should show a grid with four levels per row.
- Each level card should include a small map preview, level label, and status.
- Level 1 is unlocked by default.
- Locked levels are visible but darkened, clearly disabled, and unclickable.
- Completed levels should read as completed without overpowering unlocked-but-not-completed levels.
- The selected/clickable state should feel clear before the player starts the level.
- The design must leave room for future custom level names.
- Mobile layout should stack or use a compact grid that keeps labels readable and avoids tiny tap targets.

Use EDHB's current design language:

- Tactical hex tower-defense interface with readable routes and compact controls.
- Dark field and panel colors, teal command accents, red danger/locked accents, amber reward/completion accents.
- Thin borders, restrained glow, large rectangular menu actions, and no decorative orbs or marketing hero layout.
- Cards are acceptable because levels are repeated items, but do not put cards inside cards.
- Text must not overlap, clip, or become unreadable on desktop, narrow desktop, or mobile.

The mockup should focus on the level-select screen and the main-menu Campaign entry relationship. Do not redesign gameplay, tower controls, or the Pixi battlefield.

/**
 * Shared browser and dev-server route constants for Campaign level map files.
 *
 * Static frontend builds read checked-in Campaign map JSON from
 * `assets/campaign-levels/`. The local Vite development server can additionally
 * mount a private `__edhb` API that overwrites those files while contributors
 * are authoring Campaign content in the browser editor.
 */

/** Static browser-facing Campaign level index URL served from `assets/campaign-levels/`. */
export const CAMPAIGN_LEVELS_INDEX_URL = "/campaign-levels/index.json";

/** Static route prefix for individual checked-in Campaign map JSON files. */
export const CAMPAIGN_LEVELS_ROUTE = "/campaign-levels/";

/** Local-only Vite API route for writing checked-in Campaign level map JSON files. */
export const CAMPAIGN_LEVEL_MAPS_API_BASE = "/__edhb/campaign-levels";

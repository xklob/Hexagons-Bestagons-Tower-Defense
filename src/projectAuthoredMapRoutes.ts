/**
 * Shared browser and dev-server route constants for project-authored maps.
 *
 * Static frontend builds use the public `assets/authored-maps/` URLs to read
 * checked-in map JSON. The local Vite development server additionally mounts a
 * private `__edhb` API that can write those files during local development.
 * Keeping these strings here prevents browser clients and dev tooling from
 * drifting when a route changes.
 */

/** Local-only Vite API route for writing checked-in authored map JSON files. */
export const PROJECT_AUTHORED_MAPS_API_BASE = "/__edhb/authored-maps";

/** Static browser-facing authored-map index URL served from `assets/authored-maps/`. */
export const PROJECT_AUTHORED_MAPS_INDEX_URL = "/authored-maps/index.json";

/** Static route prefix for individual checked-in authored-map JSON files. */
export const PROJECT_AUTHORED_MAPS_ROUTE = "/authored-maps/";

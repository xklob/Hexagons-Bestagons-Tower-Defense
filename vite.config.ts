/**
 * Vite configuration for the EDHB Pixi starter.
 *
 * The dev server loads `index.html` and `src/frontend/main.ts` locally, while
 * the frontend build writes static browser output under `dist/frontend`.
 * During local development only, a private API lets the browser save authored
 * maps into the checked-in project catalog under `assets/authored-maps/`.
 */

import { defineConfig, type Plugin } from "vite";
import {
  PROJECT_AUTHORED_MAPS_DIRECTORY,
  ProjectAuthoredMapFileError,
  deleteProjectAuthoredMap,
  saveProjectAuthoredMap
} from "./dev/projectAuthoredMapFiles.js";
import {
  CAMPAIGN_LEVEL_MAPS_DIRECTORY,
  CampaignLevelMapFileError,
  saveCampaignLevelMap
} from "./dev/campaignLevelMapFiles.js";
import { CAMPAIGN_LEVEL_MAPS_API_BASE } from "./src/campaignLevelMapRoutes.js";
import { PROJECT_AUTHORED_MAPS_API_BASE } from "./src/projectAuthoredMapRoutes.js";
import type { AuthoredMapDefinition } from "./src/backend/game/types.js";

/** Vite serves the Pixi starter and writes its static bundle away from package output files. */
export default defineConfig({
  plugins: [projectAuthoredMapDevApiPlugin()],
  publicDir: "assets",
  build: {
    outDir: "dist/frontend",
    emptyOutDir: true
  },
  server: {
    host: "127.0.0.1"
  }
});

/** Mounts local-only authored-map file writes on the Vite dev server. */
function projectAuthoredMapDevApiPlugin(): Plugin {
  return {
    name: "edhb-project-authored-map-dev-api",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const requestUrl = new URL(readRequestUrl(req), "http://127.0.0.1");
        const requestMethod = readRequestMethod(req);

        if (requestUrl.pathname.startsWith(CAMPAIGN_LEVEL_MAPS_API_BASE)) {
          await handleCampaignLevelMapApiRequest(requestUrl, requestMethod, req as unknown as AsyncIterable<Uint8Array>, res);
          return;
        }

        if (!requestUrl.pathname.startsWith(PROJECT_AUTHORED_MAPS_API_BASE)) {
          next();
          return;
        }

        try {
          if (requestMethod === "GET" && requestUrl.pathname === `${PROJECT_AUTHORED_MAPS_API_BASE}/capabilities`) {
            sendJsonResponse(res, 200, { writable: true });
            return;
          }

          if (requestMethod === "POST" && requestUrl.pathname === PROJECT_AUTHORED_MAPS_API_BASE) {
            const request = parseProjectAuthoredMapSaveRequest(await readJsonRequest(req as unknown as AsyncIterable<Uint8Array>));
            const result = await saveProjectAuthoredMap(request, PROJECT_AUTHORED_MAPS_DIRECTORY);
            sendJsonResponse(res, request.overwrite === true ? 200 : 201, result);
            return;
          }

          if (requestMethod === "DELETE" && requestUrl.pathname.startsWith(`${PROJECT_AUTHORED_MAPS_API_BASE}/`)) {
            const id = decodeURIComponent(requestUrl.pathname.slice(`${PROJECT_AUTHORED_MAPS_API_BASE}/`.length));
            const result = await deleteProjectAuthoredMap(id, PROJECT_AUTHORED_MAPS_DIRECTORY);
            sendJsonResponse(res, 200, result);
            return;
          }

          sendJsonResponse(res, 404, { error: "Unknown authored-map project API route." });
        } catch (error) {
          const statusCode = error instanceof ProjectAuthoredMapFileError ? error.statusCode : 500;
          const message = error instanceof Error ? error.message : String(error);
          sendJsonResponse(res, statusCode, { error: message });
        }
      });
    }
  };
}

/** Handles local-only Campaign map writes while keeping route parsing narrow. */
async function handleCampaignLevelMapApiRequest(
  requestUrl: URL,
  requestMethod: string,
  requestBody: AsyncIterable<Uint8Array>,
  response: {
    statusCode: number;
    setHeader: (name: string, value: string) => void;
    end: (body: string) => void;
  }
): Promise<void> {
  try {
    if (requestMethod === "GET" && requestUrl.pathname === `${CAMPAIGN_LEVEL_MAPS_API_BASE}/capabilities`) {
      sendJsonResponse(response, 200, { writable: true });
      return;
    }

    if (requestMethod === "POST" && requestUrl.pathname.startsWith(`${CAMPAIGN_LEVEL_MAPS_API_BASE}/`)) {
      const levelId = decodeURIComponent(requestUrl.pathname.slice(`${CAMPAIGN_LEVEL_MAPS_API_BASE}/`.length));
      const request = parseCampaignLevelMapSaveRequest(await readJsonRequest(requestBody));
      const result = await saveCampaignLevelMap(levelId, request.definition, CAMPAIGN_LEVEL_MAPS_DIRECTORY);
      sendJsonResponse(response, 200, result);
      return;
    }

    sendJsonResponse(response, 404, { error: "Unknown Campaign map API route." });
  } catch (error) {
    const statusCode = error instanceof CampaignLevelMapFileError ? error.statusCode : 500;
    const message = error instanceof Error ? error.message : String(error);
    sendJsonResponse(response, statusCode, { error: message });
  }
}

/** Reads a small JSON body without adding a server framework dependency. */
async function readJsonRequest(request: AsyncIterable<Uint8Array>): Promise<unknown> {
  const decoder = new TextDecoder();
  let body = "";

  for await (const chunk of request) {
    body += decoder.decode(chunk);
  }

  if (!body.trim()) {
    throw new ProjectAuthoredMapFileError("Request body must be JSON.", 400);
  }

  try {
    return JSON.parse(body) as unknown;
  } catch {
    throw new ProjectAuthoredMapFileError("Request body must be valid JSON.", 400);
  }
}

function parseProjectAuthoredMapSaveRequest(value: unknown): {
  name: string;
  definition: AuthoredMapDefinition;
  overwrite?: boolean;
} {
  if (!isRecord(value)) {
    throw new ProjectAuthoredMapFileError("Save request must be a JSON object.", 400);
  }

  if (typeof value.name !== "string") {
    throw new ProjectAuthoredMapFileError("Save request name must be a string.", 400);
  }

  if (!isRecord(value.definition)) {
    throw new ProjectAuthoredMapFileError("Save request definition must be an authored map object.", 400);
  }

  if (value.overwrite !== undefined && typeof value.overwrite !== "boolean") {
    throw new ProjectAuthoredMapFileError("Save request overwrite must be a boolean when provided.", 400);
  }

  return {
    name: value.name,
    definition: value.definition as unknown as AuthoredMapDefinition,
    ...(value.overwrite === undefined ? {} : { overwrite: value.overwrite })
  };
}

function parseCampaignLevelMapSaveRequest(value: unknown): {
  definition: AuthoredMapDefinition;
} {
  if (!isRecord(value)) {
    throw new CampaignLevelMapFileError("Campaign map save request must be a JSON object.", 400);
  }

  if (!isRecord(value.definition)) {
    throw new CampaignLevelMapFileError("Campaign map save request definition must be an authored map object.", 400);
  }

  return {
    definition: value.definition as unknown as AuthoredMapDefinition
  };
}

function readRequestUrl(request: unknown): string {
  return isRecord(request) && typeof request.url === "string" ? request.url : "/";
}

function readRequestMethod(request: unknown): string {
  return isRecord(request) && typeof request.method === "string" ? request.method : "";
}

function sendJsonResponse(
  response: {
    statusCode: number;
    setHeader: (name: string, value: string) => void;
    end: (body: string) => void;
  },
  statusCode: number,
  body: unknown
): void {
  response.statusCode = statusCode;
  response.setHeader("Content-Type", "application/json");
  response.end(JSON.stringify(body));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

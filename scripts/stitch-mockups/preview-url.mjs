/**
 * Builds browser-openable file URLs for generated mockup preview pages.
 *
 * Windows browsers cannot open Linux-local `file:///home/...` URLs from WSL.
 * When the workflow runs under WSL, use the Windows UNC file URL form that
 * points at the distro through `wsl.localhost`.
 */

import path from "node:path";
import { pathToFileURL } from "node:url";

/**
 * Returns a clickable preview URL for the current host environment.
 */
export function formatPreviewUrl(filePath, env = process.env) {
  const absolutePath = path.resolve(filePath);
  const distroName = env.WSL_DISTRO_NAME;

  if (distroName && absolutePath.startsWith("/")) {
    return `file://wsl.localhost/${encodePathSegment(distroName)}${encodePosixPath(absolutePath)}`;
  }

  return pathToFileURL(absolutePath).href;
}

/**
 * Encodes one URL path segment without treating slashes as data.
 */
function encodePathSegment(segment) {
  return encodeURIComponent(segment);
}

/**
 * Encodes a POSIX absolute path for use after a file URL hostname.
 */
function encodePosixPath(absolutePath) {
  return absolutePath
    .split("/")
    .map((segment, index) => (index === 0 ? "" : encodePathSegment(segment)))
    .join("/");
}

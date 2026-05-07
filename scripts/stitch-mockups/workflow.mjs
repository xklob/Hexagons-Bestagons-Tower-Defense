/**
 * Orchestrates the local preparation and networked Stitch generation workflow.
 *
 * Offline-testable helpers handle argument parsing, reference detection, and
 * style extraction before this module calls the Stitch SDK.
 */

import { promises as fs } from "node:fs";
import path from "node:path";
import { parseArgs, resolveWorkflowPaths } from "./args.mjs";
import { buildStitchPrompt } from "./prompt.mjs";
import { copyReferenceArtifacts, detectReference } from "./reference.mjs";
import { generateStitchOptions } from "./stitch.mjs";
import { extractReferenceStyle, writeReferenceStyle } from "./style.mjs";

/**
 * Runs the full mockup generation workflow from CLI arguments.
 */
export async function runCli(argv, env = process.env) {
  const options = parseArgs(argv);

  if (options.help) {
    return { help: true, message: usage() };
  }

  const repoRoot = path.resolve(options.repoRoot);
  const promptPath = path.resolve(repoRoot, options.promptFile);
  const featurePrompt = await fs.readFile(promptPath, "utf8");
  const paths = resolveWorkflowPaths(repoRoot, options.plan);
  const reference = options.reference
    ? await detectReference(path.resolve(repoRoot, options.reference))
    : { kind: "none", files: [] };

  assertStitchCredentials(env);
  await fs.mkdir(paths.mockupsDir, { recursive: true });

  const copiedReference = await copyReferenceArtifacts(reference, paths.referenceDir);
  const style = await extractReferenceStyle(copiedReference);
  await writeReferenceStyle(style, paths.styleJsonPath, paths.styleMarkdownPath);

  const stitchPrompt = buildStitchPrompt(featurePrompt, style, copiedReference);
  await fs.writeFile(paths.stitchPromptPath, stitchPrompt, "utf8");

  const generatedOptions = await generateStitchOptions(options, copiedReference, stitchPrompt, paths.mockupsDir);
  await writeIndex(paths.indexPath, options, copiedReference, generatedOptions);
  await writeHtmlIndex(paths.htmlIndexPath, options, copiedReference, generatedOptions);
  await writeDecisionTemplate(paths.decisionPath, generatedOptions);

  return {
    options,
    paths,
    generatedOptions,
  };
}

/**
 * Ensures Stitch authentication exists before creating plan artifacts.
 */
function assertStitchCredentials(env) {
  if (!env.STITCH_API_KEY && !(env.STITCH_ACCESS_TOKEN && env.GOOGLE_CLOUD_PROJECT)) {
    throw new Error("Missing STITCH_API_KEY, or STITCH_ACCESS_TOKEN plus GOOGLE_CLOUD_PROJECT, for Stitch generation");
  }
}

/**
 * Writes the index users inspect when choosing among generated options.
 */
async function writeIndex(indexPath, options, reference, generatedOptions) {
  const lines = [
    "# UI Mockup Options",
    "",
    `Plan: \`${options.plan}\``,
    `Device: \`${options.device}\``,
    `Reference: \`${reference.kind}\``,
    "",
    "Review each option's PNG first, then open the matching HTML when available to inspect spacing, typography, and layout details.",
    "",
  ];

  for (const option of generatedOptions) {
    lines.push(`## ${option.optionSlug}`);
    lines.push("");
    lines.push(`- Screenshot: \`${path.basename(option.imagePath)}\``);
    lines.push(`- HTML: \`${option.htmlPath ? path.basename(option.htmlPath) : "not available"}\``);
    lines.push(`- Notes: \`${path.basename(option.notesPath)}\``);
    lines.push("");
  }

  await fs.writeFile(indexPath, `${lines.join("\n")}\n`, "utf8");
}

/**
 * Writes a browser-friendly preview page for generated mockup options.
 */
export async function writeHtmlIndex(htmlIndexPath, options, reference, generatedOptions) {
  await fs.writeFile(htmlIndexPath, renderHtmlIndex(options, reference, generatedOptions), "utf8");
}

/**
 * Builds the static HTML used to compare generated mockup screenshots.
 */
export function renderHtmlIndex(options, reference, generatedOptions) {
  const optionCards = generatedOptions.map((option) => renderOptionCard(option)).join("\n");
  const generatedAt = new Date().toISOString();

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(options.plan)} UI Mockup Preview</title>
    <style>
      :root {
        color: #e5f9ff;
        background: #071011;
        font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        font-synthesis: none;
        text-rendering: optimizeLegibility;
      }

      * {
        box-sizing: border-box;
      }

      body {
        margin: 0;
        min-width: 320px;
        background:
          linear-gradient(180deg, rgba(45, 212, 191, 0.08), transparent 320px),
          #071011;
      }

      main {
        width: min(1440px, 100%);
        margin: 0 auto;
        padding: 24px;
      }

      header {
        display: grid;
        gap: 8px;
        padding-block: 0 20px;
        border-bottom: 1px solid rgba(148, 163, 184, 0.22);
      }

      h1,
      h2,
      p {
        margin: 0;
      }

      h1 {
        font-size: clamp(1.35rem, 2.2vw, 2rem);
        font-weight: 700;
        letter-spacing: 0;
      }

      .meta {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        color: #9fb6c4;
        font-size: 0.875rem;
      }

      .pill {
        border: 1px solid rgba(45, 212, 191, 0.28);
        background: rgba(10, 24, 27, 0.88);
        padding: 5px 8px;
      }

      .grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 360px), 1fr));
        gap: 18px;
        padding-block: 22px;
      }

      .option {
        display: grid;
        gap: 12px;
        min-width: 0;
        border: 1px solid rgba(45, 212, 191, 0.24);
        background: rgba(8, 18, 21, 0.92);
        padding: 12px;
      }

      .option h2 {
        font-size: 0.95rem;
        letter-spacing: 0;
      }

      .preview {
        display: grid;
        place-items: center;
        min-height: 220px;
        overflow: auto;
        border: 1px solid rgba(148, 163, 184, 0.18);
        background: #020708;
      }

      .preview img {
        display: block;
        width: 100%;
        height: auto;
      }

      .links {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }

      a {
        color: #6ff7e8;
        text-decoration: none;
      }

      a:hover,
      a:focus-visible {
        color: #f8fafc;
        text-decoration: underline;
      }

      .links a {
        border: 1px solid rgba(111, 247, 232, 0.34);
        padding: 6px 8px;
        font-size: 0.875rem;
      }

      footer {
        color: #9fb6c4;
        font-size: 0.8125rem;
        padding-top: 10px;
        border-top: 1px solid rgba(148, 163, 184, 0.18);
      }
    </style>
  </head>
  <body>
    <main>
      <header>
        <h1>${escapeHtml(options.plan)} UI Mockup Preview</h1>
        <div class="meta">
          <span class="pill">Device: ${escapeHtml(options.device)}</span>
          <span class="pill">Reference: ${escapeHtml(reference.kind)}</span>
          <span class="pill">Options: ${generatedOptions.length}</span>
        </div>
      </header>
      <section class="grid" aria-label="Generated mockup options">
${optionCards}
      </section>
      <footer>Generated ${escapeHtml(generatedAt)}. Open each HTML link to inspect the generated layout details.</footer>
    </main>
  </body>
</html>
`;
}

/**
 * Renders one mockup option preview card.
 */
function renderOptionCard(option) {
  const imagePath = path.basename(option.imagePath);
  const htmlPath = option.htmlPath ? path.basename(option.htmlPath) : null;
  const notesPath = path.basename(option.notesPath);

  return `        <article class="option">
          <h2>${escapeHtml(option.optionSlug)}</h2>
          <a class="preview" href="${escapeAttribute(imagePath)}">
            <img src="${escapeAttribute(imagePath)}" alt="${escapeAttribute(option.optionSlug)} screenshot" loading="lazy" />
          </a>
          <nav class="links" aria-label="${escapeAttribute(option.optionSlug)} files">
            <a href="${escapeAttribute(imagePath)}">Screenshot</a>
            ${htmlPath ? `<a href="${escapeAttribute(htmlPath)}">Generated HTML</a>` : ""}
            <a href="${escapeAttribute(notesPath)}">Notes</a>
          </nav>
        </article>`;
}

/**
 * Escapes text for HTML element content.
 */
function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

/**
 * Escapes text for HTML attribute values.
 */
function escapeAttribute(value) {
  return escapeHtml(value).replaceAll("\"", "&quot;");
}

/**
 * Writes a decision template that should be completed before implementation.
 */
async function writeDecisionTemplate(decisionPath, generatedOptions) {
  const optionList = generatedOptions.map((option) => `- ${option.optionSlug}:`).join("\n");
  const content = [
    "# Mockup Decision",
    "",
    "Complete this before implementation begins.",
    "",
    "## Options Reviewed",
    "",
    optionList,
    "",
    "## Selected Direction",
    "",
    "- Selected option:",
    "- Changes requested before implementation:",
    "- Notes to record in the ExecPlan Decision Log:",
    "",
  ].join("\n");

  await fs.writeFile(decisionPath, content, "utf8");
}

/**
 * Returns command usage for `--help` and argument errors.
 */
export function usage() {
  return [
    "Usage:",
    "  npm run stitch:mockups -- --plan 19-plan-name --prompt-file prompt.md [options]",
    "",
    "Options:",
    "  --reference <path>     Local PNG/JPG/WEBP image, HTML/CSS file, or Stitch export folder",
    "  --variants <1-5>       Number of mockup options to generate (default: 4)",
    "  --device <type>        DESKTOP, MOBILE, TABLET, or AGNOSTIC (default: DESKTOP)",
    "  --model <id>           GEMINI_3_PRO or GEMINI_3_FLASH (default: GEMINI_3_PRO)",
    "  --project-id <id>      Reuse an existing Stitch project",
    "  --title <title>        Title for a newly created Stitch project",
    "  --repo-root <path>     Repository root for tests or nonstandard invocation",
  ].join("\n");
}

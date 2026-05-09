/**
 * Tests the offline portions of the Stitch mockup generation workflow.
 *
 * These tests protect argument validation, reference artifact handling, CSS
 * extraction, and credential failures without calling the live Stitch service.
 */

import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { parseArgs, resolveWorkflowPaths } from "../scripts/stitch-mockups/args.mjs";
import { buildStitchPrompt } from "../scripts/stitch-mockups/prompt.mjs";
import { formatPreviewUrl } from "../scripts/stitch-mockups/preview-url.mjs";
import { copyReferenceArtifacts, detectReference } from "../scripts/stitch-mockups/reference.mjs";
import { extractReferenceStyle, writeReferenceStyle } from "../scripts/stitch-mockups/style.mjs";
import { renderHtmlIndex, runCli } from "../scripts/stitch-mockups/workflow.mjs";

test("parseArgs validates required options and default values", () => {
  const options = parseArgs([
    "--plan",
    "19-hud-redesign",
    "--prompt-file",
    "prompt.md",
    "--variants",
    "3",
  ], "/repo");

  assert.equal(options.plan, "19-hud-redesign");
  assert.equal(options.promptFile, "prompt.md");
  assert.equal(options.variants, 3);
  assert.equal(options.device, "DESKTOP");
  assert.equal(options.model, "GEMINI_3_PRO");
  assert.equal(options.repoRoot, "/repo");
});

test("parseArgs rejects unsafe plan names", () => {
  assert.throws(
    () => parseArgs(["--plan", "../escape", "--prompt-file", "prompt.md"]),
    /plan filename stem/,
  );
  assert.throws(
    () => parseArgs(["--plan", "dashboard", "--prompt-file", "prompt.md"]),
    /NN-short-kebab-name/,
  );
});

test("reference bundles are detected and copied with supported files only", async () => {
  const tempDir = await makeTempDir();
  const bundleDir = path.join(tempDir, "bundle");
  const referenceDir = path.join(tempDir, "plans", "19-ui", "mockups", "reference");
  await fs.mkdir(path.join(bundleDir, "screen"), { recursive: true });
  await fs.mkdir(path.join(bundleDir, "theme"), { recursive: true });
  await fs.mkdir(path.join(bundleDir, "nested"), { recursive: true });
  await fs.writeFile(path.join(bundleDir, "preview.png"), "fake image");
  await fs.writeFile(path.join(bundleDir, "screen", "index.html"), "<link rel=\"stylesheet\" href=\"../theme/styles.css\"><main></main>");
  await fs.writeFile(path.join(bundleDir, "theme", "styles.css"), "main { color: #123456; }");
  await fs.writeFile(path.join(bundleDir, "nested", "styles.css"), "main { color: #abcdef; }");
  await fs.writeFile(path.join(bundleDir, ".env"), "SECRET=value");

  const reference = await detectReference(bundleDir);
  const copied = await copyReferenceArtifacts(reference, referenceDir);

  assert.equal(reference.kind, "bundle");
  assert.equal(path.basename(reference.imagePath), "preview.png");
  assert.equal(path.basename(reference.htmlPath), "index.html");
  assert.deepEqual(copied.files.map((file) => path.relative(referenceDir, file)).sort(), [
    path.join("nested", "styles.css"),
    "preview.png",
    path.join("screen", "index.html"),
    path.join("theme", "styles.css"),
  ]);
  const style = await extractReferenceStyle(copied);
  assert.ok(style.colors.includes("#123456"));
  assert.ok(style.colors.includes("#abcdef"));
  await assert.rejects(() => fs.access(path.join(referenceDir, ".env")));
});

test("standalone HTML references copy local linked stylesheets", async () => {
  const tempDir = await makeTempDir();
  const referenceDir = path.join(tempDir, "plans", "19-ui", "mockups", "reference");
  const htmlPath = path.join(tempDir, "reference.html");
  const cssPath = path.join(tempDir, "styles.css");
  await fs.writeFile(htmlPath, "<link rel=\"stylesheet\" href=\"styles.css?v=1\"><main></main>");
  await fs.writeFile(cssPath, "main { color: #654321; padding: 12px; }");

  const reference = await detectReference(htmlPath);
  const copied = await copyReferenceArtifacts(reference, referenceDir);
  const style = await extractReferenceStyle(copied);

  assert.equal(reference.kind, "html");
  assert.deepEqual(copied.files.map((file) => path.relative(referenceDir, file)).sort(), [
    "reference.html",
    "styles.css",
  ]);
  assert.ok(style.colors.includes("#654321"));
  assert.ok(style.spacing.some((value) => value.includes("padding")));
  assert.deepEqual(style.warnings, []);
});

test("standalone CSS references copy and extract local imports", async () => {
  const tempDir = await makeTempDir();
  const referenceDir = path.join(tempDir, "plans", "19-ui", "mockups", "reference");
  const cssPath = path.join(tempDir, "styles.css");
  const baseCssPath = path.join(tempDir, "styles", "base.css");
  const themeCssPath = path.join(tempDir, "styles", "theme.css");
  const nestedCssPath = path.join(tempDir, "shared", "nested.css");

  await fs.mkdir(path.dirname(baseCssPath), { recursive: true });
  await fs.mkdir(path.dirname(nestedCssPath), { recursive: true });
  await fs.writeFile(cssPath, [
    "@import \"./styles/base.css\";",
    "@import url(\"./styles/theme.css\");",
  ].join("\n"));
  await fs.writeFile(baseCssPath, [
    "@import \"../shared/nested.css\";",
    ".shell { color: #224466; }",
  ].join("\n"));
  await fs.writeFile(themeCssPath, ".shell { font-family: Inter, sans-serif; }");
  await fs.writeFile(nestedCssPath, ".shell { gap: 10px; background: #abcdef; }");

  const reference = await detectReference(cssPath);
  const copied = await copyReferenceArtifacts(reference, referenceDir);
  const style = await extractReferenceStyle(copied);

  assert.equal(reference.kind, "css");
  assert.deepEqual(copied.files.map((file) => path.relative(referenceDir, file)).sort(), [
    path.join("shared", "nested.css"),
    "styles.css",
    path.join("styles", "base.css"),
    path.join("styles", "theme.css"),
  ]);
  assert.ok(style.colors.includes("#224466"));
  assert.ok(style.colors.includes("#abcdef"));
  assert.ok(style.fontFamilies.some((value) => value.includes("Inter")));
  assert.ok(style.spacing.some((value) => value.includes("gap")));
  assert.deepEqual(style.warnings, []);
});

test("reference style extraction ignores conditional local CSS imports", async () => {
  const tempDir = await makeTempDir();
  const referenceDir = path.join(tempDir, "plans", "19-ui", "mockups", "reference");
  const cssPath = path.join(tempDir, "styles.css");

  await fs.writeFile(cssPath, [
    "@import \"./base.css\";",
    "@import url(\"./all.css\") all;",
    "@import url(\"./all-and.css\") all and (min-width: 900px);",
    "@import url(\"./layer.css\") layer(reference);",
    "@import url(\"./print.css\") print;",
    "@import url(\"./wide.css\") screen and (min-width: 900px);",
    "@import url(\"./supports.css\") supports(display: grid);",
    ".shell { color: #111111; }",
  ].join("\n"));
  await fs.writeFile(path.join(tempDir, "base.css"), ".shell { color: #224466; gap: 10px; }");
  await fs.writeFile(path.join(tempDir, "all.css"), ".shell { color: #00aa55; }");
  await fs.writeFile(path.join(tempDir, "all-and.css"), ".shell { color: #ee0000; }");
  await fs.writeFile(path.join(tempDir, "layer.css"), ".shell { background: #336699; }");
  await fs.writeFile(path.join(tempDir, "print.css"), ".shell { color: #ff00ff; font-family: PrintOnly, serif; }");
  await fs.writeFile(path.join(tempDir, "wide.css"), ".shell { color: #123abc; }");
  await fs.writeFile(path.join(tempDir, "supports.css"), ".shell { color: #fedcba; border-radius: 99px; }");

  const reference = await detectReference(cssPath);
  const copied = await copyReferenceArtifacts(reference, referenceDir);
  const style = await extractReferenceStyle(copied);

  assert.ok(style.colors.includes("#111111"));
  assert.ok(style.colors.includes("#224466"));
  assert.ok(style.colors.includes("#00aa55"));
  assert.ok(style.colors.includes("#336699"));
  assert.ok(!style.colors.includes("#ee0000"));
  assert.ok(!style.colors.includes("#ff00ff"));
  assert.ok(!style.colors.includes("#123abc"));
  assert.ok(!style.colors.includes("#fedcba"));
  assert.ok(!style.fontFamilies.some((value) => value.includes("PrintOnly")));
  assert.ok(!style.radii.includes("99px"));
  assert.deepEqual(style.warnings, []);
});

test("extractReferenceStyle reads linked CSS and writes summaries", async () => {
  const tempDir = await makeTempDir();
  const htmlPath = path.join(tempDir, "index.html");
  const cssPath = path.join(tempDir, "styles.css");
  const jsonPath = path.join(tempDir, "reference-style.json");
  const markdownPath = path.join(tempDir, "reference-style.md");

  await fs.writeFile(htmlPath, [
    "<html><head><link rel=\"stylesheet\" href=\"styles.css\"></head>",
    "<body><nav></nav><button style=\"margin-top: 8px\">Save</button></body></html>",
  ].join(""));
  await fs.writeFile(cssPath, [
    ".panel {",
    "  color: #123456;",
    "  font-family: Inter, sans-serif;",
    "  border-radius: 12px;",
    "  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.18);",
    "  padding: 24px;",
    "}",
  ].join("\n"));

  const style = await extractReferenceStyle({ kind: "html", htmlPath, cssPaths: [] });
  await writeReferenceStyle(style, jsonPath, markdownPath);
  const markdown = await fs.readFile(markdownPath, "utf8");

  assert.ok(style.colors.includes("#123456"));
  assert.ok(style.fontFamilies.includes("Inter,sans-serif"));
  assert.ok(style.radii.includes("12px"));
  assert.ok(style.spacing.some((value) => value.includes("padding")));
  assert.match(markdown, /# Reference Style/);
});

test("buildStitchPrompt keeps reference influence style-only", () => {
  const prompt = buildStitchPrompt(
    "Add a tower-comparison overlay to the DOM command shell.",
    {
      colors: ["#123456"],
      fontFamilies: ["Inter,sans-serif"],
      radii: ["12px"],
      shadows: [],
      spacing: [],
    },
    { kind: "bundle", imagePath: "/tmp/preview.png" },
  );

  assert.match(prompt, /visual language/);
  assert.match(prompt, /Do not clone/);
  assert.match(prompt, /tower-comparison overlay/);
  assert.match(prompt, /#123456/);
  assert.match(prompt, /board-first strategy game interface/);
});

test("runCli fails clearly when Stitch credentials are missing", async () => {
  const repoRoot = await makeTempDir();
  const promptPath = path.join(repoRoot, "prompt.md");
  await fs.writeFile(promptPath, "Design a selected-tower upgrade panel.");

  await assert.rejects(
    () => runCli([
      "--repo-root",
      repoRoot,
      "--plan",
      "19-upgrade-panel",
      "--prompt-file",
      "prompt.md",
    ], {}),
    /Missing STITCH_API_KEY/,
  );
});

test("resolveWorkflowPaths keeps artifacts inside the plan folder", () => {
  const paths = resolveWorkflowPaths("/repo", "19-settings-ui");

  assert.equal(paths.mockupsDir, "/repo/plans/19-settings-ui/mockups");
  assert.equal(paths.referenceDir, "/repo/plans/19-settings-ui/mockups/reference");
  assert.equal(paths.htmlIndexPath, "/repo/plans/19-settings-ui/mockups/index.html");
});

test("renderHtmlIndex links generated screenshots, HTML, and notes", () => {
  const html = renderHtmlIndex(
    { plan: "19-settings-ui", device: "DESKTOP" },
    { kind: "bundle" },
    [
      {
        optionSlug: "option-01",
        imagePath: "/repo/plans/19-settings-ui/mockups/option-01.png",
        htmlPath: "/repo/plans/19-settings-ui/mockups/option-01.html",
        notesPath: "/repo/plans/19-settings-ui/mockups/option-01-notes.md",
      },
    ],
  );

  assert.match(html, /19-settings-ui UI Mockup Preview/);
  assert.match(html, /Device: DESKTOP/);
  assert.match(html, /option-01\.png/);
  assert.match(html, /option-01\.html/);
  assert.match(html, /option-01-notes\.md/);
});

test("formatPreviewUrl uses wsl.localhost file URLs under WSL", () => {
  assert.equal(
    formatPreviewUrl("/home/caleb/EDHB/plans/22-ui-refactor/mockups/index.html", {
      WSL_DISTRO_NAME: "Ubuntu-24.04",
    }),
    "file://wsl.localhost/Ubuntu-24.04/home/caleb/EDHB/plans/22-ui-refactor/mockups/index.html",
  );
  assert.equal(
    formatPreviewUrl("/home/caleb/EDHB/plans/mock ups/index.html", {
      WSL_DISTRO_NAME: "Ubuntu 24.04",
    }),
    "file://wsl.localhost/Ubuntu%2024.04/home/caleb/EDHB/plans/mock%20ups/index.html",
  );
});

/**
 * Creates a test-owned temporary directory.
 */
async function makeTempDir() {
  return fs.mkdtemp(path.join(os.tmpdir(), "stitch-mockups-"));
}

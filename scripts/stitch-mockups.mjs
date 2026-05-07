#!/usr/bin/env node
/**
 * Command entrypoint for generating Google Stitch UI mockup options.
 *
 * EDHB uses this contributor tool before substantial frontend implementation
 * so agents can present several visual directions and record the selected one
 * in the active ExecPlan.
 */

import path from "node:path";
import { pathToFileURL } from "node:url";
import { formatPreviewUrl } from "./stitch-mockups/preview-url.mjs";
import { runCli, usage } from "./stitch-mockups/workflow.mjs";

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runCli(process.argv.slice(2))
    .then((result) => {
      if (result.help) {
        console.log(result.message);
        return;
      }

      console.log(`Generated ${result.generatedOptions.length} Stitch mockup option(s).`);
      console.log(`Review: ${path.relative(process.cwd(), result.paths.indexPath)}`);
      console.log(`Preview: ${formatPreviewUrl(result.paths.htmlIndexPath)}`);
    })
    .catch((error) => {
      console.error(error.message);
      console.error("");
      console.error(usage());
      process.exitCode = 1;
    });
}

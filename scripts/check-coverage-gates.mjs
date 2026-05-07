#!/usr/bin/env node

/**
 * Checks EDHB's grouped Vitest coverage gates from coverage/lcov.info.
 *
 * Run `npm run coverage` first, or use `npm run coverage:check` to generate
 * coverage and check the gates together.
 */

import { readFileSync } from "node:fs";

const LCOV_PATH = "coverage/lcov.info";
const THRESHOLD = 90;
const GROUPS = [
  { name: "src/frontend", prefix: "src/frontend/" },
  { name: "src/backend", prefix: "src/backend/" },
  { name: "src", prefix: "src/" }
];

let lcov;

try {
  lcov = readFileSync(LCOV_PATH, "utf8");
} catch {
  console.error(`Missing ${LCOV_PATH}. Run npm run coverage first.`);
  process.exit(1);
}

const totals = new Map(GROUPS.map((group) => [group.name, emptyTotals()]));
let current = null;

for (const line of lcov.split("\n")) {
  if (line.startsWith("SF:")) {
    addRecord(current, totals);
    current = {
      file: normalizeCoveragePath(line.slice(3)),
      linesFound: 0,
      linesHit: 0,
      functionsFound: 0,
      functionsHit: 0,
      branchesFound: 0,
      branchesHit: 0
    };
    continue;
  }

  if (current === null) {
    continue;
  }

  if (line.startsWith("LF:")) {
    current.linesFound = Number(line.slice(3));
  } else if (line.startsWith("LH:")) {
    current.linesHit = Number(line.slice(3));
  } else if (line.startsWith("FNF:")) {
    current.functionsFound = Number(line.slice(4));
  } else if (line.startsWith("FNH:")) {
    current.functionsHit = Number(line.slice(4));
  } else if (line.startsWith("BRF:")) {
    current.branchesFound = Number(line.slice(4));
  } else if (line.startsWith("BRH:")) {
    current.branchesHit = Number(line.slice(4));
  }
}

addRecord(current, totals);

let failed = false;

console.log(`Coverage gates: ${THRESHOLD}% minimum for lines, functions, and branches.`);

for (const group of GROUPS) {
  const total = totals.get(group.name) ?? emptyTotals();
  const metrics = [
    ["lines", total.linesHit, total.linesFound],
    ["functions", total.functionsHit, total.functionsFound],
    ["branches", total.branchesHit, total.branchesFound]
  ];
  const rendered = metrics.map(([name, hit, found]) => `${name} ${formatPercent(hit, found)} (${hit}/${found})`);

  console.log(`${group.name}: ${rendered.join(", ")}`);

  for (const [name, hit, found] of metrics) {
    if (percent(hit, found) < THRESHOLD) {
      failed = true;
      console.error(`${group.name} ${name} coverage is below ${THRESHOLD}%.`);
    }
  }
}

if (failed) {
  process.exit(1);
}

function emptyTotals() {
  return {
    linesFound: 0,
    linesHit: 0,
    functionsFound: 0,
    functionsHit: 0,
    branchesFound: 0,
    branchesHit: 0
  };
}

function addRecord(record, totalsByGroup) {
  if (record === null) {
    return;
  }

  for (const group of GROUPS) {
    if (!record.file.startsWith(group.prefix)) {
      continue;
    }

    const total = totalsByGroup.get(group.name);

    total.linesFound += record.linesFound;
    total.linesHit += record.linesHit;
    total.functionsFound += record.functionsFound;
    total.functionsHit += record.functionsHit;
    total.branchesFound += record.branchesFound;
    total.branchesHit += record.branchesHit;
  }
}

function normalizeCoveragePath(path) {
  const normalized = path.replaceAll("\\", "/");
  const srcIndex = normalized.indexOf("src/");

  return srcIndex >= 0 ? normalized.slice(srcIndex) : normalized;
}

function percent(hit, found) {
  return found === 0 ? 100 : (hit / found) * 100;
}

function formatPercent(hit, found) {
  return `${percent(hit, found).toFixed(2)}%`;
}

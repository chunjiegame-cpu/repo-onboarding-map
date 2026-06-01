#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { createRepoMap, formatRepoMap } from "../src/index.js";

const args = parseArgs(process.argv.slice(2));

if (args.help) {
  printHelp();
  process.exit(0);
}

try {
  const root = path.resolve(process.cwd(), args.path ?? ".");
  const map = createRepoMap(root, { maxDepth: args.maxDepth });

  if (args.json) {
    console.log(JSON.stringify(map, null, 2));
  } else {
    const output = formatRepoMap(map);
    if (args.output) {
      fs.writeFileSync(path.resolve(process.cwd(), args.output), output);
      console.log(`Repository map written to ${path.resolve(process.cwd(), args.output)}`);
    } else {
      process.stdout.write(output);
    }
  }
} catch (error) {
  console.error(`repo-map: ${error.message}`);
  process.exit(1);
}

function parseArgs(argv) {
  const parsed = { path: undefined, json: false, output: undefined, maxDepth: 3, help: false };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help" || arg === "-h") parsed.help = true;
    else if (arg === "--json") parsed.json = true;
    else if (arg === "--out" || arg === "-o") parsed.output = argv[++index];
    else if (arg === "--max-depth") parsed.maxDepth = Number(argv[++index]);
    else if (!arg.startsWith("-") && !parsed.path) parsed.path = arg;
    else throw new Error(`Unknown argument: ${arg}`);
  }

  if (!Number.isInteger(parsed.maxDepth) || parsed.maxDepth < 1) {
    throw new Error("--max-depth expects a positive integer");
  }

  return parsed;
}

function printHelp() {
  console.log(`Usage: repo-map [path] [options]

Options:
  --json              Print machine-readable JSON
  --max-depth <n>     Directory depth to inspect (default: 3)
  -o, --out <file>    Write Markdown output to a file
  -h, --help          Show help
`);
}

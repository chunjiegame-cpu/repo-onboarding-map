import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createRepoMap, formatRepoMap } from "../src/index.js";

test("creates a useful onboarding map", () => {
  const root = makeRepo();
  const map = createRepoMap(root);

  assert.equal(map.name, "demo-repo");
  assert.equal(map.packageManager, "npm");
  assert.ok(map.entrypoints.some((entry) => entry.path === "src/index.js"));
  assert.ok(map.languages.some((item) => item.language === "JavaScript"));
});

test("formats Markdown output", () => {
  const markdown = formatRepoMap(createRepoMap(makeRepo()));

  assert.match(markdown, /First commands/);
  assert.match(markdown, /npm install/);
  assert.match(markdown, /Maintenance signals/);
});

test("CLI help renders", () => {
  const bin = fileURLToPath(new URL("../bin/repo-map.js", import.meta.url));
  const output = execFileSync(process.execPath, [bin, "--help"], { encoding: "utf8" });

  assert.match(output, /Usage: repo-map/);
});

function makeRepo() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "repo-map-"));
  fs.mkdirSync(path.join(root, "src"));
  fs.mkdirSync(path.join(root, ".github", "workflows"), { recursive: true });
  fs.writeFileSync(path.join(root, "package.json"), JSON.stringify({
    name: "demo-repo",
    description: "A demo repository for onboarding map tests.",
    scripts: { test: "node --test", dev: "node src/index.js" },
    bin: { demo: "./src/index.js" }
  }));
  fs.writeFileSync(path.join(root, "package-lock.json"), "{}");
  fs.writeFileSync(path.join(root, "README.md"), "# Demo");
  fs.writeFileSync(path.join(root, "CONTRIBUTING.md"), "# Contributing");
  fs.writeFileSync(path.join(root, ".github", "workflows", "ci.yml"), "name: CI");
  fs.writeFileSync(path.join(root, "src", "index.js"), "console.log('demo');");
  return root;
}

import fs from "node:fs";
import path from "node:path";

const IGNORE_DIRS = new Set([".git", "node_modules", "dist", "build", "coverage", ".next", ".turbo", "vendor"]);
const LANGUAGE_EXTENSIONS = new Map([
  [".js", "JavaScript"],
  [".jsx", "JavaScript"],
  [".ts", "TypeScript"],
  [".tsx", "TypeScript"],
  [".py", "Python"],
  [".go", "Go"],
  [".rs", "Rust"],
  [".java", "Java"],
  [".cs", "C#"],
  [".rb", "Ruby"],
  [".php", "PHP"],
  [".md", "Markdown"],
  [".yml", "YAML"],
  [".yaml", "YAML"],
  [".json", "JSON"]
]);

export function createRepoMap(root, options = {}) {
  const absoluteRoot = path.resolve(root);
  const maxDepth = options.maxDepth ?? 3;
  const files = walk(absoluteRoot, absoluteRoot, maxDepth);
  const packageJson = readJson(path.join(absoluteRoot, "package.json"));
  const importantFiles = findImportantFiles(files);

  return {
    root: absoluteRoot,
    name: packageJson?.name ?? path.basename(absoluteRoot),
    summary: summarizeRepo(files, packageJson),
    packageManager: detectPackageManager(files),
    scripts: packageJson?.scripts ?? {},
    entrypoints: detectEntrypoints(files, packageJson),
    languages: detectLanguages(files),
    importantFiles,
    directories: summarizeDirectories(files),
    maintenanceSignals: detectMaintenanceSignals(files)
  };
}

export function formatRepoMap(map) {
  const lines = [
    `# Repository onboarding map: ${map.name}`,
    "",
    map.summary,
    "",
    "## First commands",
    "",
    ...firstCommands(map).map((command) => `- \`${command}\``),
    "",
    "## Entrypoints",
    "",
    ...formatList(map.entrypoints, (entry) => `- \`${entry.path}\` - ${entry.reason}`),
    "",
    "## Scripts",
    "",
    ...formatList(Object.entries(map.scripts), ([name, command]) => `- \`${name}\`: \`${command}\``),
    "",
    "## Languages",
    "",
    ...formatList(map.languages, (item) => `- ${item.language}: ${item.files} files`),
    "",
    "## Important files",
    "",
    ...formatList(map.importantFiles, (file) => `- \`${file.path}\` - ${file.reason}`),
    "",
    "## Directory map",
    "",
    ...formatList(map.directories, (dir) => `- \`${dir.path}/\` - ${dir.files} files`),
    "",
    "## Maintenance signals",
    "",
    ...formatList(map.maintenanceSignals, (signal) => `- ${signal}`)
  ];

  return `${lines.join("\n")}\n`;
}

function walk(root, current, maxDepth, depth = 0) {
  if (depth > maxDepth) return [];

  const entries = fs.readdirSync(current, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    if (entry.name.startsWith(".") && ![".github", ".gitignore"].includes(entry.name)) continue;
    if (entry.isDirectory() && IGNORE_DIRS.has(entry.name)) continue;

    const absolute = path.join(current, entry.name);
    const relative = path.relative(root, absolute).replace(/\\/g, "/");

    if (entry.isDirectory()) {
      files.push(...walk(root, absolute, maxDepth, depth + 1));
    } else if (entry.isFile()) {
      files.push({ path: relative, name: entry.name, ext: path.extname(entry.name).toLowerCase() });
    }
  }

  return files;
}

function summarizeRepo(files, packageJson) {
  const parts = [`Found ${files.length} tracked source/documentation files in the inspected tree.`];
  if (packageJson?.description) parts.push(packageJson.description);
  return parts.join(" ");
}

function detectPackageManager(files) {
  if (files.some((file) => file.path === "pnpm-lock.yaml")) return "pnpm";
  if (files.some((file) => file.path === "yarn.lock")) return "yarn";
  if (files.some((file) => file.path === "package-lock.json")) return "npm";
  if (files.some((file) => file.path === "uv.lock")) return "uv";
  if (files.some((file) => file.path === "poetry.lock")) return "poetry";
  return null;
}

function detectEntrypoints(files, packageJson) {
  const entries = [];
  const add = (filePath, reason) => {
    if (filePath && files.some((file) => file.path === filePath) && !entries.some((entry) => entry.path === filePath)) {
      entries.push({ path: filePath, reason });
    }
  };

  if (typeof packageJson?.main === "string") add(packageJson.main, "package.json main");
  for (const binPath of Object.values(packageJson?.bin ?? {})) add(String(binPath).replace(/^\.\//, ""), "CLI binary");

  for (const candidate of ["src/index.js", "src/index.ts", "index.js", "server.js", "app.js", "main.py", "cmd/main.go"]) {
    add(candidate, "common application entrypoint");
  }

  return entries;
}

function detectLanguages(files) {
  const counts = new Map();
  for (const file of files) {
    const language = LANGUAGE_EXTENSIONS.get(file.ext);
    if (language) counts.set(language, (counts.get(language) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([language, fileCount]) => ({ language, files: fileCount }))
    .sort((a, b) => b.files - a.files);
}

function findImportantFiles(files) {
  const reasons = new Map([
    ["README.md", "project overview"],
    ["CONTRIBUTING.md", "contributor workflow"],
    ["SECURITY.md", "security policy"],
    ["CHANGELOG.md", "release history"],
    ["package.json", "Node package metadata"],
    [".github/workflows/ci.yml", "continuous integration"]
  ]);

  return files
    .filter((file) => reasons.has(file.path))
    .map((file) => ({ path: file.path, reason: reasons.get(file.path) }));
}

function summarizeDirectories(files) {
  const counts = new Map();
  for (const file of files) {
    const first = file.path.includes("/") ? file.path.split("/")[0] : ".";
    counts.set(first, (counts.get(first) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([directory, fileCount]) => ({ path: directory, files: fileCount }))
    .sort((a, b) => a.path.localeCompare(b.path));
}

function detectMaintenanceSignals(files) {
  const signals = [];
  if (files.some((file) => file.path.startsWith(".github/workflows/"))) signals.push("CI workflow is present.");
  if (files.some((file) => file.path === "CONTRIBUTING.md")) signals.push("Contributor documentation is present.");
  if (files.some((file) => file.path === "SECURITY.md")) signals.push("Security reporting policy is present.");
  if (files.some((file) => file.path === "CHANGELOG.md")) signals.push("Changelog is present.");
  return signals.length ? signals : ["No explicit maintenance files were found in the inspected tree."];
}

function firstCommands(map) {
  const commands = [];
  if (map.packageManager === "npm") commands.push("npm install");
  if (map.packageManager === "pnpm") commands.push("pnpm install");
  if (map.packageManager === "yarn") commands.push("yarn install");
  if (map.scripts.test) commands.push(`${map.packageManager ?? "npm"} test`);
  if (map.scripts.dev) commands.push(`${map.packageManager ?? "npm"} run dev`);
  if (commands.length === 0) commands.push("Read README.md for setup instructions");
  return commands;
}

function formatList(items, formatter) {
  return items.length ? items.map(formatter) : ["- None detected"];
}

function readJson(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return null;
  }
}

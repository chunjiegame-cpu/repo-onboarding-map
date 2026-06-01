# Repo Onboarding Map

[![CI](https://github.com/chunjiegame-cpu/repo-onboarding-map/actions/workflows/ci.yml/badge.svg)](https://github.com/chunjiegame-cpu/repo-onboarding-map/actions/workflows/ci.yml)
[![Node](https://img.shields.io/badge/node-%3E%3D18-339933.svg)](https://nodejs.org)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)

Generate a practical onboarding map for an unfamiliar repository. The output highlights first commands, entrypoints, scripts, languages, important files, directory shape, and maintenance signals.

This is built for maintainers who want new contributors to understand a project faster without manually writing the same orientation notes every time.

## Installation

```bash
npm install -g repo-onboarding-map
```

From source:

```bash
git clone https://github.com/chunjiegame-cpu/repo-onboarding-map.git
cd repo-onboarding-map
npm install
node bin/repo-map.js .
```

## Usage

```bash
repo-map .
repo-map ../some-project --max-depth 4
repo-map . --out ONBOARDING.md
repo-map . --json
```

## Sample Output

```text
# Repository onboarding map: demo-repo

## First commands

- `npm install`
- `npm test`

## Entrypoints

- `src/index.js` - CLI binary
```

## What It Detects

| Area | Examples |
| --- | --- |
| First commands | Package manager, test script, dev script |
| Entrypoints | CLI binaries, `main`, common app files |
| Languages | File counts by language |
| Important files | README, contributing guide, security policy, CI |
| Directory map | Top-level folder file counts |
| Maintenance signals | CI, security policy, changelog, contributor docs |

## CLI Reference

| Option | Description |
| --- | --- |
| `--json` | Print machine-readable JSON. |
| `--max-depth <n>` | Directory depth to inspect. Defaults to `3`. |
| `-o, --out <file>` | Write Markdown output to a file. |
| `-h, --help` | Show help. |

## Maintainer Workflow

Use this before labeling a repository as good-first-issue friendly. The generated map can be pasted into `CONTRIBUTING.md`, issue comments, or onboarding docs.

## Development

```bash
npm install
npm test
node bin/repo-map.js . --json
```

## Known Limits

- It uses static filesystem inspection and does not execute project code.
- It intentionally ignores dependency folders and build outputs.
- It provides orientation, not architectural judgment.

## License

MIT

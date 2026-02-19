# ng-modernize-audit

> Angular Legacy Modernization Assessment Tool

---

## Problem

Legacy Angular applications accumulate:

- Deprecated APIs and lifecycle hooks
- Outdated dependencies with major version gaps
- Architectural debt (excessive NgModules, entryComponents, ViewEngine remnants)
- Legacy RxJS import patterns (`rxjs/add/...`)
- Increased upgrade risk and delivery friction

Manual analysis is time-consuming, inconsistent, and error-prone.

---

## Solution

`ng-modernize-audit` is a CLI tool that analyzes a legacy Angular project and produces an executive-quality modernization report — without touching your code.

It provides:

- **Angular version analysis** — detects current version and calculates upgrade distance to latest
- **Dependency risk assessment** — classifies packages as `LOW`, `MEDIUM`, or `HIGH` risk
- **AST-based deprecated pattern detection** — uses `ts-morph` to scan your TypeScript source
- **Modernization risk scoring** — produces a 0–100 score with a structured Risk Tier
- **Dual-format output** — `modernization-report.md` (human-readable) + `modernization-report.json` (CI/tooling-ready)

This is **not** an auto-upgrader. It is a **risk intelligence and planning tool**.

---

## Example Output

```
🔎 Analyzing Angular project...

✅ Analysis complete.
Modernization Score: 52/100
Risk Tier: High Complexity
Reports written to modernization-report.md and modernization-report.json
```

**modernization-report.md excerpt:**

```
Angular Version: 9.1.12
Upgrade Distance: 10 major versions
Modernization Score: 52/100
Risk Tier: High Complexity

High Risk Areas:
- Legacy RxJS imports detected (rxjs/add/operator/map)
- entryComponents usage found in AppModule
- 4 outdated high-risk dependencies

Recommended Strategy:
Incremental upgrade using Angular CLI migrations followed by post-upgrade refactor.
```

---

## Architecture

```
CLI
 ↓
Project Scanner
 ↓
Analyzers (Version / Dependency / AST)
 ↓
Scoring Engine
 ↓
Report Generator
 ↓
Output (Markdown + JSON)
```

### Core Modules

| Module | Responsibility |
|--------|---------------|
| `version-analyzer` | Reads `package.json`, extracts Angular/TS/RxJS versions, computes upgrade gap |
| `dependency-analyzer` | Iterates dependencies, classifies risk (LOW / MEDIUM / HIGH) |
| `ast-analyzer` | Uses `ts-morph` to detect deprecated patterns in TypeScript source |
| `scoring-engine` | Applies scoring formula, produces score + Risk Tier |
| `markdown-generator` | Renders executive-quality Markdown + JSON reports |

### Scoring Formula

```
Base score: 100
  - 5 per major Angular version gap
  - 3 per deprecated AST pattern detected
  - 2 per high-risk dependency
  - Up to -10 for outdated TypeScript
  - -5 for RxJS < 7
```

### Risk Tiers

| Score | Tier |
|-------|------|
| 80–100 | Safe |
| 60–79 | Moderate |
| 40–59 | High Complexity |
| 0–39 | Rewrite Recommended |

### AST Detection Capabilities

- `rxjs/add/...` legacy import patterns
- `entryComponents` usage in `@NgModule`
- Deprecated lifecycle hooks (`ngDoBootstrap`)
- ViewEngine remnants (`enableIvy`, `ViewEncapsulation.Native`)
- Excessive `@NgModule` usage (standalone migration signal)

---

## Installation

```bash
git clone https://github.com/your-username/ng-modernize-audit
cd ng-modernize-audit
npm install
npm run build
```

---

## Usage

### Local project

```bash
node dist/cli.js <path-to-angular-project>
```

Example:

```bash
node dist/cli.js ~/projects/my-legacy-angular-app
```

Reports are saved into `results/` at the tool root, prefixed with the project folder name:

```
results/
  my-legacy-angular-app-modernization-report.md
  my-legacy-angular-app-modernization-report.json
```

### GitHub repository

Analyze any public Angular repo directly from its GitHub URL — no manual cloning required:

```bash
node dist/ghcli.js https://github.com/owner/repo
```

Example:

```bash
node dist/ghcli.js https://github.com/mbelge/angular6-example-app
```

The repo is shallow-cloned (`--depth 1`) into a temporary directory, analyzed, and cleaned up automatically.

**Options:**

| Flag | Description |
|------|-------------|
| `--keep` | Keep the cloned repo after analysis (useful for inspecting the generated reports) |

Example with `--keep`:

```bash
node dist/ghcli.js https://github.com/mbelge/angular6-example-app --keep
```

The tool saves two files into the `results/` folder at the project root, prefixed with the repository name:

```
results/
  mbelge-angular6-example-app-modernization-report.md
  mbelge-angular6-example-app-modernization-report.json
```

- `*-modernization-report.md` — human-readable executive report
- `*-modernization-report.json` — structured data for CI pipelines or further tooling

---

## Development

```bash
npm run dev <path-to-angular-project>   # Run with ts-node (no build step)
npm run build                           # Compile TypeScript to dist/
```

---

## Tech Stack

| Dependency | Purpose |
|------------|---------|
| `commander` | CLI argument parsing |
| `ts-morph` | TypeScript AST analysis |
| `semver` | Version comparison and coercion |
| `fs-extra` | File I/O utilities |
| `chalk` | Terminal color output |
| `typescript` | TypeScript compiler |

---

## Future Vision

- Automated refactor suggestion generation
- Standalone component migration path planner
- AngularJS → Angular transformation analysis
- AI-assisted modernization recommendations
- GitHub Action integration for continuous modernization tracking

---

## License

ISC

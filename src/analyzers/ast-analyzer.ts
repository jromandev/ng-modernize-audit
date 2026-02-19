import { Project, SyntaxKind } from "ts-morph";
import path from "path";
import fs from "fs-extra";
import type { AstFinding, AstFindings } from "../types.js";

const DEPRECATED_LIFECYCLE_HOOKS = [
  "ngOnInit",       // not deprecated itself but flags if used with ngDoCheck together
  "ngDoBootstrap",
];

const VIEW_ENGINE_REMNANTS = [
  "enableIvy",
  "ngcc",
  "ViewEncapsulation.Native",
];

const RXJS_LEGACY_IMPORT_PATTERN = /^rxjs\/add\//;

export async function analyzeAst(projectPath: string): Promise<AstFindings> {
  const tsconfigPath = path.join(projectPath, "tsconfig.json");
  const hasTsconfig = await fs.pathExists(tsconfigPath);

  const project = hasTsconfig
    ? new Project({ tsConfigFilePath: tsconfigPath })
    : new Project({ skipAddingFilesFromTsConfig: true });

  if (!hasTsconfig) {
    project.addSourceFilesAtPaths(path.join(projectPath, "src/**/*.ts"));
  }

  const sourceFiles = project.getSourceFiles();
  const findings: AstFinding[] = [];
  const deprecatedPatternSet = new Set<string>();
  let ngModuleCount = 0;

  for (const sourceFile of sourceFiles) {
    const filePath = sourceFile.getFilePath();
    const relPath = path.relative(projectPath, filePath);

    // ── 1. Legacy RxJS imports (rxjs/add/...) ──────────────────────────────
    for (const importDecl of sourceFile.getImportDeclarations()) {
      const moduleSpecifier = importDecl.getModuleSpecifierValue();
      if (RXJS_LEGACY_IMPORT_PATTERN.test(moduleSpecifier)) {
        findings.push({
          file: relPath,
          type: "rxjs-legacy-import",
          detail: `Legacy RxJS import: "${moduleSpecifier}"`,
        });
        deprecatedPatternSet.add("rxjs-legacy-import");
      }
    }

    // ── 2. entryComponents in @NgModule decorator ──────────────────────────
    const callExpressions = sourceFile.getDescendantsOfKind(SyntaxKind.CallExpression);
    for (const call of callExpressions) {
      const expr = call.getExpression().getText();

      if (expr === "NgModule") {
        ngModuleCount++;
        const args = call.getArguments();
        for (const arg of args) {
          const argText = arg.getText();
          if (argText.includes("entryComponents")) {
            findings.push({
              file: relPath,
              type: "entry-component",
              detail: "NgModule uses entryComponents — migrate to standalone components",
            });
            deprecatedPatternSet.add("entry-component");
          }
        }
      }
    }

    // ── 3. ViewEngine remnants in source text ──────────────────────────────
    const fullText = sourceFile.getFullText();
    for (const remnant of VIEW_ENGINE_REMNANTS) {
      if (fullText.includes(remnant)) {
        findings.push({
          file: relPath,
          type: "view-engine-remnant",
          detail: `ViewEngine remnant detected: "${remnant}"`,
        });
        deprecatedPatternSet.add("view-engine-remnant");
      }
    }

    // ── 4. Deprecated lifecycle hooks used alongside ngDoCheck ────────────
    const classDecls = sourceFile.getClasses();
    for (const cls of classDecls) {
      const methodNames = cls.getMethods().map((m) => m.getName());
      if (methodNames.includes("ngDoBootstrap")) {
        findings.push({
          file: relPath,
          type: "deprecated-lifecycle",
          detail: `Class "${cls.getName() ?? "unknown"}" implements ngDoBootstrap`,
        });
        deprecatedPatternSet.add("deprecated-lifecycle");
      }
    }
  }

  // ── 5. Excessive NgModule usage heuristic ───────────────────────────────
  if (ngModuleCount > 5) {
    findings.push({
      file: "(project-wide)",
      type: "excessive-ngmodule",
      detail: `${ngModuleCount} NgModule declarations found — consider migrating to standalone components`,
    });
    deprecatedPatternSet.add("excessive-ngmodule");
  }

  return {
    findings,
    deprecatedPatterns: Array.from(deprecatedPatternSet),
    fileCount: sourceFiles.length,
  };
}

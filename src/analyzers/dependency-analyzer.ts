import fs from "fs-extra";
import path from "path";
import type { DependencyEntry, DependencyInfo } from "../types.js";

interface PackageJson {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}

const RISK_MAP: Record<string, "LOW" | "MEDIUM" | "HIGH"> = {
  "@angular/http": "HIGH",
  "tslint": "HIGH",
  "codelyzer": "MEDIUM",
  "protractor": "HIGH",
  "@angular/flex-layout": "MEDIUM",
  "ngx-bootstrap": "LOW",
  "angular2-jwt": "MEDIUM",
};

const LEGACY_PACKAGES: Record<string, string> = {
  "@angular/http": "Deprecated — use @angular/common/http instead",
  "tslint": "Deprecated — migrate to ESLint (@angular-eslint)",
  "codelyzer": "Deprecated — replaced by @angular-eslint/codelyzer-equivalents",
  "protractor": "Deprecated — migrate to Cypress or Playwright",
  "@angular/flex-layout": "No longer actively maintained",
  "ngx-bootstrap": "Consider using Angular Material or CDK",
  "angular2-jwt": "Deprecated — use @auth0/angular-jwt or custom interceptors",
};

export async function analyzeDependencies(projectPath: string): Promise<DependencyInfo> {
  const pkgPath = path.join(projectPath, "package.json");

  if (!(await fs.pathExists(pkgPath))) {
    throw new Error(`No package.json found at: ${pkgPath}`);
  }

  const pkg = (await fs.readJson(pkgPath)) as PackageJson;
  const allDeps = { ...pkg.dependencies, ...pkg.devDependencies };

  const angularPackages: DependencyEntry[] = [];
  const legacyPackages: DependencyEntry[] = [];
  const deprecatedModules: string[] = [];

  for (const [name, version] of Object.entries(allDeps)) {
    const risk = RISK_MAP[name] ?? "LOW";
    const entry: DependencyEntry = { name, version, isLegacy: false, risk };

    if (name.startsWith("@angular/")) {
      angularPackages.push(entry);
    }

    const legacyReason = LEGACY_PACKAGES[name];
    if (legacyReason) {
      legacyPackages.push({ ...entry, isLegacy: true, reason: legacyReason });
      deprecatedModules.push(name);
    }
  }

  const highRiskCount = legacyPackages.filter((p) => p.risk === "HIGH").length;

  return {
    total: Object.keys(allDeps).length,
    angularPackages,
    legacyPackages,
    deprecatedModules,
    highRiskCount,
  };
}

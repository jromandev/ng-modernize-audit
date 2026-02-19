import fs from "fs-extra";
import path from "path";
import semver from "semver";
import type { VersionInfo } from "../types.js";

const CURRENT_ANGULAR_MAJOR = 19;

interface PackageJson {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  engines?: Record<string, string>;
}

export async function analyzeVersions(projectPath: string): Promise<VersionInfo> {
  const pkgPath = path.join(projectPath, "package.json");

  if (!(await fs.pathExists(pkgPath))) {
    throw new Error(`No package.json found at: ${pkgPath}`);
  }

  const pkg = (await fs.readJson(pkgPath)) as PackageJson;
  const allDeps = { ...pkg.dependencies, ...pkg.devDependencies };

  const getVersion = (name: string): string | null => {
    const raw = allDeps[name];
    if (!raw) return null;
    // Strip semver range prefixes like ^, ~, >=, etc.
    return raw.replace(/^[\^~>=<]+/, "").split(" ")[0] ?? null;
  };

  const angularVersion = getVersion("@angular/core");
  const angularCliVersion = getVersion("@angular/cli");
  const typescriptVersion = getVersion("typescript");
  const rxjsVersion = getVersion("rxjs");
  const nodeEngineRequired = pkg.engines?.["node"] ?? null;

  const angularMajor = angularVersion ? (semver.coerce(angularVersion)?.major ?? null) : null;
  const angularMajorGap = angularMajor !== null ? Math.max(0, CURRENT_ANGULAR_MAJOR - angularMajor) : 0;

  return {
    angularVersion,
    angularCliVersion,
    typescriptVersion,
    rxjsVersion,
    nodeEngineRequired,
    angularMajorGap,
  };
}

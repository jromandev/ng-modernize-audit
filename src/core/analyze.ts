import { analyzeVersions } from "../analyzers/version-analyzer.js";
import { analyzeDependencies } from "../analyzers/dependency-analyzer.js";
import { analyzeAst } from "../analyzers/ast-analyzer.js";
import { calculateScore } from "../scoring/scoring-engine.js";
import { generateMarkdownReport } from "../report/markdown-generator.js";
import fs from "fs-extra";
import path from "path";

export interface AnalyzeOptions {
  /** Directory to write reports into. Defaults to projectPath. */
  outputDir?: string;
  /** Filename prefix, e.g. "owner-repo". Defaults to empty string. */
  prefix?: string;
}

export async function analyzeProject(projectPath: string, options: AnalyzeOptions = {}) {
  const versions = await analyzeVersions(projectPath);
  const dependencies = await analyzeDependencies(projectPath);
  const astFindings = await analyzeAst(projectPath);

  const { score, riskTier } = calculateScore({
    versions,
    dependencies,
    astFindings,
  });

  const report = generateMarkdownReport({
    versions,
    dependencies,
    astFindings,
    score,
    riskTier,
  });

  const jsonReport = {
    generatedAt: new Date().toISOString(),
    score,
    riskTier,
    versions,
    dependencies: {
      total: dependencies.total,
      legacyPackages: dependencies.legacyPackages,
      highRiskCount: dependencies.highRiskCount,
    },
    astFindings,
  };

  const outputDir = options.outputDir ?? projectPath;
  const prefix = options.prefix ? `${options.prefix}-` : "";

  await fs.ensureDir(outputDir);

  const mdPath = path.join(outputDir, `${prefix}modernization-report.md`);
  const jsonPath = path.join(outputDir, `${prefix}modernization-report.json`);

  await Promise.all([
    fs.writeFile(mdPath, report),
    fs.writeFile(jsonPath, JSON.stringify(jsonReport, null, 2)),
  ]);

  return { score, riskTier, mdPath, jsonPath };
}
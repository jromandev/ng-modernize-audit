export interface VersionInfo {
  angularVersion: string | null;
  typescriptVersion: string | null;
  rxjsVersion: string | null;
  angularCliVersion: string | null;
  nodeEngineRequired: string | null;
  angularMajorGap: number;
}

export interface DependencyEntry {
  name: string;
  version: string;
  isLegacy: boolean;
  risk: "LOW" | "MEDIUM" | "HIGH";
  reason?: string;
}

export interface DependencyInfo {
  total: number;
  angularPackages: DependencyEntry[];
  legacyPackages: DependencyEntry[];
  deprecatedModules: string[];
  highRiskCount: number;
}

export interface AstFinding {
  file: string;
  type: "entry-component" | "rxjs-legacy-import" | "deprecated-lifecycle" | "excessive-ngmodule" | "view-engine-remnant";
  detail: string;
}

export interface AstFindings {
  findings: AstFinding[];
  deprecatedPatterns: string[];
  fileCount: number;
}

export type RiskTier = "Safe" | "Moderate" | "High Complexity" | "Rewrite Recommended";

export interface ScoreResult {
  score: number;
  riskTier: RiskTier;
}

export interface ScoreInput {
  versions: VersionInfo;
  dependencies: DependencyInfo;
  astFindings: AstFindings;
}

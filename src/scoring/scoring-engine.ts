import semver from "semver";
import type { RiskTier, ScoreInput, ScoreResult } from "../types.js";

/**
 * Calculates a modernization score (0–100) and risk tier.
 *
 * Scoring formula (as per spec):
 *  Base: 100
 *  - 5 per major Angular version gap
 *  - 3 per deprecated AST pattern detected
 *  - 2 per high-risk dependency
 *  Additional penalties:
 *  - TypeScript < 4: -10, TypeScript < 5: -5
 *  - RxJS < 7: -5
 *
 * Risk Tiers:
 *  80–100 → Safe
 *  60–79  → Moderate
 *  40–59  → High Complexity
 *  0–39   → Rewrite Recommended
 */
export function calculateScore(input: ScoreInput): ScoreResult {
  const { versions, dependencies, astFindings } = input;

  let score = 100;

  // -5 per major Angular version gap
  score -= versions.angularMajorGap * 5;

  // -3 per deprecated AST pattern
  score -= astFindings.deprecatedPatterns.length * 3;

  // -2 per high-risk dependency
  score -= dependencies.highRiskCount * 2;

  // TypeScript recency
  const tsMajor = parseVersionMajor(versions.typescriptVersion);
  if (tsMajor !== null) {
    if (tsMajor < 4) score -= 10;
    else if (tsMajor < 5) score -= 5;
  }

  // RxJS recency
  if (versions.rxjsVersion !== null) {
    const coerced = semver.coerce(versions.rxjsVersion);
    if (coerced && coerced.major < 7) score -= 5;
  }

  const finalScore = Math.max(0, Math.min(100, score));
  const riskTier = getRiskTier(finalScore);

  return { score: finalScore, riskTier };
}

function getRiskTier(score: number): RiskTier {
  if (score >= 80) return "Safe";
  if (score >= 60) return "Moderate";
  if (score >= 40) return "High Complexity";
  return "Rewrite Recommended";
}

function parseVersionMajor(version: string | null): number | null {
  if (!version) return null;
  const coerced = semver.coerce(version);
  return coerced?.major ?? null;
}

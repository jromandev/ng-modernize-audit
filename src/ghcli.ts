#!/usr/bin/env node

import { Command } from "commander";
import chalk from "chalk";
import path from "path";
import { fetchGitHubRepo, parseGitHubUrl } from "./github/github-fetcher.js";
import { analyzeProject } from "./core/analyze.js";

const program = new Command();

program
  .name("ng-modernize-audit-gh")
  .description("Analyze a remote Angular project directly from a GitHub URL")
  .argument("<githubUrl>", "GitHub repository URL (e.g. https://github.com/owner/repo)")
  .option("--keep", "Keep the cloned repository after analysis (skips cleanup)")
  .action(async (githubUrl: string, options: { keep?: boolean }) => {
    let parsed;
    try {
      parsed = parseGitHubUrl(githubUrl);
    } catch {
      console.error(chalk.red("❌ Invalid GitHub URL:"), githubUrl);
      process.exit(1);
    }

    console.log(chalk.blue(`🔎 Fetching ${chalk.bold(`${parsed.owner}/${parsed.repo}`)} from GitHub...\n`));

    let cleanup: (() => Promise<void>) | undefined;

    try {
      const { localPath, cleanup: cleanupFn } = await fetchGitHubRepo(githubUrl);
      cleanup = cleanupFn;

      console.log(chalk.dim(`   Cloned to: ${localPath}`));
      console.log(chalk.blue("\n📊 Analyzing Angular project...\n"));

      const result = await analyzeProject(localPath, {
        outputDir: path.join(process.cwd(), "results"),
        prefix: `${parsed.owner}-${parsed.repo}`,
      });

      console.log(chalk.green("✅ Analysis complete."));
      console.log(chalk.yellow(`Modernization Score: ${result.score}/100`));
      console.log(chalk.cyan(`Risk Tier: ${result.riskTier}`));
      console.log(chalk.dim(`Reports saved to:\n  ${result.mdPath}\n  ${result.jsonPath}`));

      if (options.keep) {
        console.log(chalk.dim(`\nRepository kept at: ${localPath}`));
      } else {
        await cleanupFn();
        cleanup = undefined;
        console.log(chalk.dim("\nTemporary clone removed."));
      }
    } catch (err) {
      console.error(chalk.red("❌ Analysis failed:"), err);
      if (cleanup) await cleanup();
      process.exit(1);
    }
  });

program.parse();

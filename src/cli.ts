#!/usr/bin/env node

import { Command } from "commander";
import { analyzeProject } from "./core/analyze.js";
import chalk from "chalk";
import path from "path";

const program = new Command();

program
  .name("ng-modernize-audit")
  .description("Angular Legacy Modernization Assessment Tool")
  .argument("<projectPath>", "Path to Angular project")
  .action(async (projectPath) => {
    console.log(chalk.blue("🔎 Analyzing Angular project...\n"));

    const prefix = path.basename(path.resolve(projectPath));
    const outputDir = path.join(process.cwd(), "results");

    try {
      const result = await analyzeProject(projectPath, { outputDir, prefix });
      console.log(chalk.green("✅ Analysis complete."));
      console.log(chalk.yellow(`Modernization Score: ${result.score}/100`));
      console.log(chalk.cyan(`Risk Tier: ${result.riskTier}`));
      console.log(chalk.dim(`Reports saved to:\n  ${result.mdPath}\n  ${result.jsonPath}`));
    } catch (err) {
      console.error(chalk.red("❌ Analysis failed:"), err);
    }
  });

program.parse();
import { execFileSync } from "child_process";
import os from "os";
import path from "path";
import fs from "fs-extra";

export interface FetchedRepo {
  localPath: string;
  cleanup: () => Promise<void>;
}

/**
 * Parses a GitHub URL and returns { owner, repo }.
 * Accepts:
 *   https://github.com/owner/repo
 *   https://github.com/owner/repo.git
 *   git@github.com:owner/repo.git
 */
export function parseGitHubUrl(url: string): { owner: string; repo: string } {
  // SSH format: git@github.com:owner/repo.git
  const sshMatch = url.match(/git@github\.com:([^/]+)\/([^.]+)(\.git)?$/);
  if (sshMatch?.[1] && sshMatch?.[2]) {
    return { owner: sshMatch[1], repo: sshMatch[2] };
  }

  // HTTPS format: https://github.com/owner/repo[.git]
  const httpsMatch = url.match(/github\.com\/([^/]+)\/([^/?.#]+)/);
  if (httpsMatch?.[1] && httpsMatch?.[2]) {
    const repo = httpsMatch[2].replace(/\.git$/, "");
    return { owner: httpsMatch[1], repo };
  }

  throw new Error(`Cannot parse GitHub URL: "${url}"`);
}

/**
 * Shallow-clones a GitHub repository into a temporary directory.
 * Returns the local path and a cleanup function to remove it afterward.
 */
export async function fetchGitHubRepo(url: string): Promise<FetchedRepo> {
  const { owner, repo } = parseGitHubUrl(url);

  const tmpDir = path.join(os.tmpdir(), `ng-audit-${owner}-${repo}-${Date.now()}`);
  await fs.ensureDir(tmpDir);

  const cloneUrl = `https://github.com/${owner}/${repo}.git`;

  try {
    execFileSync("git", ["clone", "--depth", "1", "--quiet", cloneUrl, tmpDir], {
      stdio: ["ignore", "ignore", "pipe"],
    });
  } catch (err) {
    await fs.remove(tmpDir);
    const stderr = err instanceof Error && "stderr" in err
      ? String((err as NodeJS.ErrnoException & { stderr: Buffer }).stderr)
      : "";
    throw new Error(`git clone failed for ${cloneUrl}:\n${stderr}`);
  }

  return {
    localPath: tmpDir,
    cleanup: () => fs.remove(tmpDir),
  };
}

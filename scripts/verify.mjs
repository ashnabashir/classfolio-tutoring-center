import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
const run = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const failures = [];
try {
  if (run("rev-parse", "--is-inside-work-tree") !== "true")
    failures.push("not a git worktree");
  const email = run("config", "user.email");
  if (!email.endsWith("example.invalid"))
    failures.push(`unsafe commit email: ${email}`);
  const remotes = run("remote");
  for (const remote of remotes.split(/\r?\n/).filter(Boolean)) {
    const urls = run("remote", "get-url", "--all", remote)
      .split(/\r?\n/)
      .filter(Boolean);
    for (const url of urls) {
      const safeHttps = /^https:\/\/github\.com\/[^/\s]+\/[^/\s]+(?:\.git)?$/i.test(
        url,
      );
      const safeSsh = /^git@github\.com:[^/\s]+\/[^/\s]+(?:\.git)?$/i.test(url);
      if (!safeHttps && !safeSsh)
        failures.push(`unsafe remote URL configured for ${remote}`);
    }
  }
  const tracked = run("ls-files").split(/\r?\n/).filter(Boolean);
  for (const file of tracked) {
    if (/^(node_modules|dist|coverage)\//.test(file))
      failures.push(`generated/dependency file tracked: ${file}`);
    if (/(^|\/)\.env($|\.)|\.(pem|key|p12|pfx)$/i.test(file))
      failures.push(`sensitive file tracked: ${file}`);
  }
  for (const required of [
    "README.md",
    "docs/ARCHITECTURE.md",
    "docs/DATA_MODEL.md",
    "docs/INTERVIEW.md",
    "docs/OWNERSHIP_DECLARATION.md",
    "docs/SECURITY_SUBMISSION.md",
    "package-lock.json",
  ]) {
    if (!existsSync(required))
      failures.push(`missing required file: ${required}`);
  }
  const ignore = readFileSync(".gitignore", "utf8");
  for (const entry of ["node_modules", "dist"])
    if (!ignore.includes(entry)) failures.push(`.gitignore missing ${entry}`);
  console.log(`Tracked files: ${tracked.length}`);
  console.log(`Commit count: ${run("rev-list", "--count", "HEAD") || "0"}`);
  console.log(`Configured author: ${run("config", "user.name")} <${email}>`);
  console.log(`Remotes: ${remotes || "none"}`);
} catch (error) {
  failures.push(error instanceof Error ? error.message : String(error));
}
if (failures.length) {
  failures.forEach((failure) => console.error(`FAIL: ${failure}`));
  process.exitCode = 1;
} else console.log("Repository verification: PASS");

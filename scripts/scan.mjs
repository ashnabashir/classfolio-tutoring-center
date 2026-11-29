import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative } from "node:path";
const root = new URL("..", import.meta.url).pathname.replace(/^\/(.:)/, "$1");
const ignored = new Set([
  "node_modules",
  "dist",
  ".git",
  "coverage",
  "package-lock.json",
]);
const textExt = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".mjs",
  ".json",
  ".md",
  ".html",
  ".css",
  ".yml",
  ".yaml",
  ".env",
]);
const patterns = [
  ["private key", /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/],
  ["AWS access key", /AKIA[0-9A-Z]{16}/],
  ["GitHub token", /gh[pousr]_[A-Za-z0-9_]{30,}/],
  ["Stripe live key", /sk_live_[A-Za-z0-9]{16,}/],
  [
    "generic assigned secret",
    /(?:api[_-]?key|client[_-]?secret|password|auth[_-]?token)\s*[:=]\s*['"][^'"]{8,}['"]/i,
  ],
  [
    "non-demo email",
    /\b[A-Z0-9._%+-]+@(?![^\s]+\.invalid\b)[A-Z0-9.-]+\.[A-Z]{2,}\b/i,
  ],
];
let findings = 0;
function walk(directory) {
  for (const name of readdirSync(directory)) {
    if (ignored.has(name)) continue;
    const path = join(directory, name);
    if (statSync(path).isDirectory()) walk(path);
    else if (textExt.has(extname(path)) || name.startsWith(".env")) scan(path);
  }
}
function scan(path) {
  const lines = readFileSync(path, "utf8").split(/\r?\n/);
  lines.forEach((line, index) => {
    for (const [label, pattern] of patterns) {
      if (pattern.test(line)) {
        // Documentation names patterns and localhost tooling may include safe examples.
        if (
          relative(root, path).startsWith("scripts") ||
          line.includes("example.invalid") ||
          line.includes("localhost")
        )
          continue;
        console.log(
          `${relative(root, path)}:${index + 1} [${label}] ${line.trim().slice(0, 120)}`,
        );
        findings++;
      }
    }
  });
}
walk(root);
if (findings) {
  console.error(`Scan found ${findings} item(s). Review before submission.`);
  process.exitCode = 1;
} else console.log("Secret/PII heuristic scan: 0 findings");

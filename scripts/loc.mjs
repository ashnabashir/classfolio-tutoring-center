import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative } from "node:path";

const root = new URL("..", import.meta.url).pathname.replace(/^\/(.:)/, "$1");
const included = new Set([
  ".ts",
  ".tsx",
  ".css",
  ".mjs",
  ".md",
  ".html",
  ".json",
]);
const excluded = new Set(["node_modules", "dist", ".git", "coverage", ".vite"]);
const files = [];
function walk(directory) {
  for (const name of readdirSync(directory)) {
    if (excluded.has(name) || name === "package-lock.json") continue;
    const path = join(directory, name);
    if (statSync(path).isDirectory()) walk(path);
    else if (included.has(extname(path))) files.push(path);
  }
}
walk(root);
let total = 0;
let qualifying = 0;
let generated = 0;
let source = 0;
let tests = 0;
let docs = 0;
let seed = 0;
for (const file of files) {
  const count = readFileSync(file, "utf8")
    .split(/\r?\n/)
    .filter((line) => line.trim()).length;
  const name = relative(root, file).replaceAll("\\", "/");
  const contents = readFileSync(file, "utf8");
  const generatedArtifact =
    name.includes(".generated.") ||
    name === "docs/OPERATIONS_REFERENCE.md" ||
    contents.split(/\r?\n/, 1)[0].includes("@generated");
  total += count;
  if (generatedArtifact) generated += count;
  else qualifying += count;
  if (name.startsWith("src/")) source += count;
  if (name.includes(".test.")) tests += count;
  if (name.startsWith("docs/") || name === "README.md") docs += count;
  if (name === "src/data/seed.ts") seed += count;
}
console.log(`Qualifying hand-authored nonblank lines: ${qualifying}`);
console.log(`Excluded generated/reference lines: ${generated}`);
console.log(`Total first-party nonblank lines: ${total}`);
console.log(`Application and tests (src): ${source}`);
console.log(`Tests: ${tests}`);
console.log(`Documentation: ${docs}`);
console.log(
  `Seed data: ${seed} (${source ? ((seed / source) * 100).toFixed(1) : 0}% of src)`,
);
console.log(`Files counted: ${files.length}`);

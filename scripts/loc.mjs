import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative } from "node:path";

const root = new URL("..", import.meta.url).pathname.replace(/^\/(.:)/, "$1");
const sourceRoot = join(root, "src");
const extensions = new Set([".ts", ".tsx", ".css"]);
const packagingFloor = 22_500;
const sourceFiles = [];

function walk(directory) {
  for (const name of readdirSync(directory)) {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) walk(path);
    else if (extensions.has(extname(path))) sourceFiles.push(path);
  }
}

function nonblankCount(contents) {
  return contents.split(/\r?\n/).filter((line) => line.trim().length > 0)
    .length;
}

function exclusion(name, contents) {
  if (/\.(test|spec)\.[^.]+$/i.test(name)) return "tests/specs";
  if (/(^|\/)(seed|seeds)(\/|\.|$)/i.test(name)) return "seeds";
  if (/(^|\/)(fixture|fixtures)(\/|\.|$)/i.test(name)) return "fixtures";
  if (/(^|\/)(sample|samples|mock|mocks)(\/|\.|$)/i.test(name))
    return "samples/mocks";
  if (
    /\.generated\./i.test(name) ||
    contents.split(/\r?\n/, 1)[0]?.includes("@generated")
  )
    return "generated";
  return undefined;
}

walk(sourceRoot);
const productFiles = [];
const excluded = new Map();
let productLines = 0;
let excludedLines = 0;

for (const path of sourceFiles) {
  const name = relative(root, path).replaceAll("\\", "/");
  const contents = readFileSync(path, "utf8");
  const lines = nonblankCount(contents);
  const reason = exclusion(name, contents);
  if (reason) {
    excludedLines += lines;
    excluded.set(reason, (excluded.get(reason) ?? 0) + lines);
  } else {
    productLines += lines;
    productFiles.push({ name, lines });
  }
}

productFiles.sort((first, second) => second.lines - first.lines);

console.log("============================================================");
console.log(
  ` PRODUCT-ONLY NONBLANK LOC: ${productLines.toLocaleString("en-US")}`,
);
console.log(" Scope: src/**/*.{ts,tsx,css}");
console.log(
  " Excludes: tests/specs, seeds, fixtures, samples/mocks, generated files",
);
console.log(" Docs, scripts, tooling and build output are outside the scope");
console.log(` Packaging floor: ${packagingFloor.toLocaleString("en-US")}`);
console.log("============================================================");
console.log(`Product files: ${productFiles.length}`);
console.log(`Excluded src lines: ${excludedLines.toLocaleString("en-US")}`);
for (const [reason, lines] of [...excluded].sort())
  console.log(`  ${reason}: ${lines.toLocaleString("en-US")}`);
console.log("Largest product files:");
for (const file of productFiles.slice(0, 15))
  console.log(`  ${String(file.lines).padStart(6)}  ${file.name}`);

if (process.argv.includes("--files")) {
  console.log("All product files:");
  for (const file of productFiles)
    console.log(`  ${String(file.lines).padStart(6)}  ${file.name}`);
}

if (process.argv.includes("--gate")) {
  if (productLines < packagingFloor) {
    console.error(
      `PACKAGING GATE: FAIL (${productLines.toLocaleString("en-US")} < ${packagingFloor.toLocaleString("en-US")})`,
    );
    process.exitCode = 1;
  } else {
    console.log(
      `PACKAGING GATE: PASS (${(productLines - packagingFloor).toLocaleString("en-US")} LOC margin)`,
    );
  }
}

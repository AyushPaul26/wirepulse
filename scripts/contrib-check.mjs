import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));

// 1. Enforce zero runtime dependencies
const runtimeDeps = Object.keys(pkg.dependencies ?? {});
if (runtimeDeps.length > 0) {
  console.error(`✖ FAIL: wirepulse must maintain zero runtime dependencies. Found: ${runtimeDeps.join(", ")}`);
  process.exit(1);
}
console.log("✔ Zero runtime dependencies verified");

// 2. Run build & unit tests
execSync("npm run build && npm run test:unit", { stdio: "inherit" });

// 3. Compile every template × every theme and verify GitHub CSP safety
const { compileDiagram, TEMPLATES, THEME_NAMES } = await import("../dist/index.js");
let checked = 0;
for (const tpl of TEMPLATES) {
  for (const theme of THEME_NAMES) {
    const res = compileDiagram(tpl.source, { theme });
    if (res.errors.length > 0) {
      console.error(`✖ FAIL: Template "${tpl.id}" with theme "${theme}" had parse errors`);
      process.exit(1);
    }
    if (!res.validation.githubSafe) {
      console.error(`✖ FAIL: Template "${tpl.id}" with theme "${theme}" failed GitHub CSP check`);
      process.exit(1);
    }
    checked++;
  }
}

console.log(`✔ Contrib check passed: ${checked} template × theme SVGs verified GitHub-CSP-safe!`);

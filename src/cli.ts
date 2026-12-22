#!/usr/bin/env node
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import {
  analyzeGitHubRepo,
  compileDiagram,
  convertComposeToWirepulse,
  convertMermaidToWirepulse,
  extractSourceFromSvg,
  generateWirepulseFromSnapshot,
  isDockerComposeSource,
  parseGitHubRepoRef,
  startMcpServer,
  VERSION,
} from "./index.js";
import type { RepoPreset } from "./repo-analyzer.js";
import { startStudioServer } from "./studio.js";
import { getTemplateById, TEMPLATES } from "./templates.js";
import { THEME_NAMES } from "./themes.js";
import type { ThemeName } from "./types.js";
import { validateSvg } from "./validator.js";

const useColor =
  process.env.NO_COLOR === undefined &&
  (process.env.FORCE_COLOR !== undefined || Boolean(process.stdout.isTTY));
const fmt = (code: string, s: string) => (useColor ? `\x1b[${code}m${s}\x1b[0m` : s);

const HELP = `
${fmt("1;36", "wirepulse")} ${fmt("2", `v${VERSION}`)} — Pure zero-JS animated architecture SVGs for GitHub READMEs

${fmt("1", "USAGE")}
  wirepulse <command> [options]

${fmt("1", "COMMANDS")}
  build <file>      Compile a .wp, .mmd (Mermaid), or .json diagram into an animated .svg
  repo <target>     Auto-generate an animated SVG from a local folder (.) or GitHub repo (owner/repo)
  import <file>     Convert a Mermaid flowchart (.mmd) or Docker Compose (.yml/.yaml) into .wp
  watch <file>      Watch a diagram file and rebuild automatically on save
  studio            Launch the local interactive Visual Studio in your browser
  extract <svg>     Extract embedded .wp source from a self-contained wirepulse SVG
  mcp               Start zero-dependency MCP server over stdio (Claude Code, Cursor, Codex)
  validate <svg>    Verify GitHub README / Camo CSP safety of an SVG file
  init [file]       Scaffold a starter architecture.wp diagram
  templates         List all built-in architecture templates

${fmt("1", "OPTIONS")}
  -o, --out <path>        Output SVG path (default: <input>.svg)
  -t, --theme <name>      Override theme (${THEME_NAMES.join(", ")})
      --light-dark        Emit both -light.svg and -dark.svg + print <picture> Markdown
      --speed <num>       Animation speed multiplier (e.g. 0.5, 1, 1.5, 2)
      --no-grid           Hide background dot grid
      --no-watermark      Hide subtle corner watermark
  -p, --port <num>        Studio HTTP port (default: 4173)
  -f, --file <path>       Attach a .wp file to Studio for live Ctrl+S saving
      --no-open           Do not auto-open browser when starting Studio
      --preset <name>     Repo output preset: architecture | stack-card (default: architecture)
      --template <id>     Template id for \`init\` (default: ai-agent-mcp)
  -v, --version           Show version
  -h, --help              Show this help

${fmt("1", "EXAMPLES")}
  npx wirepulse studio
  npx wirepulse init architecture.wp --template microservices-kafka
  npx wirepulse build architecture.wp -o docs/architecture.svg
  npx wirepulse build architecture.wp --light-dark
  npx wirepulse validate docs/architecture.svg
`;

function openBrowser(url: string): void {
  const cmd =
    process.platform === "win32"
      ? "cmd"
      : process.platform === "darwin"
        ? "open"
        : "xdg-open";
  const args =
    process.platform === "win32" ? ["/c", "start", "", url] : [url];
  try {
    const child = spawn(cmd, args, { detached: true, stdio: "ignore" });
    child.unref();
  } catch {
    // non-fatal if headless
  }
}

function defaultOutPath(inputPath: string): string {
  const parsed = path.parse(inputPath);
  return path.join(parsed.dir, `${parsed.name}.svg`);
}

function buildOnce(
  inputPath: string,
  outPath: string,
  themeOverride: ThemeName | undefined,
  speedMul: number,
  showGrid: boolean,
  includeWatermark: boolean,
  lightDark: boolean
): boolean {
  if (!fs.existsSync(inputPath)) {
    console.error(`${fmt("31", "Error:")} Input file not found: ${inputPath}`);
    return false;
  }

  const source = fs.readFileSync(inputPath, "utf8");
  const outDir = path.dirname(outPath);
  if (outDir && !fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  if (lightDark) {
    const parsed = path.parse(outPath);
    const lightPath = path.join(parsed.dir, `${parsed.name}-light.svg`);
    const darkPath = path.join(parsed.dir, `${parsed.name}-dark.svg`);

    const lightRes = compileDiagram(source, {
      theme: "paper",
      speedMultiplier: speedMul,
      showGrid,
      includeWatermark,
    });
    const darkRes = compileDiagram(source, {
      theme: "midnight",
      speedMultiplier: speedMul,
      showGrid,
      includeWatermark,
    });

    for (const err of lightRes.errors) {
      console.error(`${fmt("33", `Warn (line ${err.line}):`)} ${err.message}`);
    }

    fs.writeFileSync(lightPath, lightRes.svg, "utf8");
    fs.writeFileSync(darkPath, darkRes.svg, "utf8");

    console.log(
      `${fmt("32", "✔")} Built light (${(lightRes.validation.bytes / 1024).toFixed(1)} KB) → ${fmt("36", lightPath)}`
    );
    console.log(
      `${fmt("32", "✔")} Built dark  (${(darkRes.validation.bytes / 1024).toFixed(1)} KB) → ${fmt("36", darkPath)}`
    );
    console.log(`\n${fmt("1", "GitHub README.md snippet:")}`);
    console.log(`<picture>`);
    console.log(`  <source media="(prefers-color-scheme: dark)" srcset="${path.basename(darkPath)}" />`);
    console.log(`  <source media="(prefers-color-scheme: light)" srcset="${path.basename(lightPath)}" />`);
    console.log(`  <img alt="Architecture Diagram" src="${path.basename(darkPath)}" />`);
    console.log(`</picture>`);
    return lightRes.validation.githubSafe && darkRes.validation.githubSafe;
  }

  const res = compileDiagram(source, {
    theme: themeOverride,
    speedMultiplier: speedMul,
    showGrid,
    includeWatermark,
  });

  for (const err of res.errors) {
    console.error(`${fmt("33", `Warn (line ${err.line}):`)} ${err.message}`);
  }

  fs.writeFileSync(outPath, res.svg, "utf8");

  const statusTag = res.validation.githubSafe
    ? fmt("32", "GitHub CSP Safe")
    : fmt("31", "CSP Issues");

  console.log(
    `${fmt("32", "✔")} Built ${fmt("36", outPath)} (${(res.validation.bytes / 1024).toFixed(1)} KB · ${statusTag})`
  );
  return res.validation.githubSafe;
}

async function main(): Promise<void> {
  let parsed;
  try {
    parsed = parseArgs({
      allowPositionals: true,
      options: {
        out: { type: "string", short: "o" },
        theme: { type: "string", short: "t" },
        "light-dark": { type: "boolean", default: false },
        speed: { type: "string" },
        "no-grid": { type: "boolean", default: false },
        "no-watermark": { type: "boolean", default: false },
        port: { type: "string", short: "p" },
        file: { type: "string", short: "f" },
        "no-open": { type: "boolean", default: false },
        preset: { type: "string" },
        template: { type: "string" },
        version: { type: "boolean", short: "v", default: false },
        help: { type: "boolean", short: "h", default: false },
      },
    });
  } catch (err) {
    console.error(`${fmt("31", "Error:")} ${err instanceof Error ? err.message : String(err)}`);
    process.exit(2);
  }

  const { values, positionals } = parsed;

  if (values.help || positionals.length === 0) {
    console.log(HELP);
    return;
  }
  if (values.version) {
    console.log(VERSION);
    return;
  }

  const cmd = positionals[0].toLowerCase();
  const themeOverride = values.theme ? (values.theme.toLowerCase() as ThemeName) : undefined;
  const speedMul = values.speed ? Number(values.speed) : 1;
  const showGrid = !values["no-grid"];
  const includeWatermark = !values["no-watermark"];

  if (cmd === "templates") {
    console.log(`\n${fmt("1;36", "Built-in wirepulse templates:")}\n`);
    for (const t of TEMPLATES) {
      console.log(`  ${fmt("1", t.id.padEnd(22))} ${t.description}`);
    }
    console.log(`\nRun ${fmt("36", "wirepulse init architecture.wp --template <id>")} to scaffold one.\n`);
    return;
  }

  if (cmd === "init") {
    const target = path.resolve(positionals[1] || "architecture.wp");
    const tplId = values.template || "ai-agent-mcp";
    const tpl = getTemplateById(tplId);
    if (!tpl) {
      console.error(`${fmt("31", "Error:")} Unknown template "${tplId}". Run \`wirepulse templates\`.`);
      process.exit(1);
    }
    if (fs.existsSync(target)) {
      console.error(`${fmt("31", "Error:")} File already exists: ${target}`);
      process.exit(1);
    }
    fs.writeFileSync(target, tpl.source, "utf8");
    console.log(`${fmt("32", "✔")} Created ${fmt("36", target)} using template "${tpl.name}".`);
    console.log(`  Next: ${fmt("36", `wirepulse build ${path.basename(target)}`)} or ${fmt("36", `wirepulse studio --file ${path.basename(target)}`)}`);
    return;
  }

  if (cmd === "validate") {
    const target = positionals[1];
    if (!target || !fs.existsSync(target)) {
      console.error(`${fmt("31", "Error:")} Please provide an existing SVG file path.`);
      process.exit(1);
    }
    const content = fs.readFileSync(target, "utf8");
    const res = validateSvg(content);
    console.log(
      `${res.githubSafe ? fmt("32", "✔ PASS") : fmt("31", "✖ FAIL")} ${target} (${(res.bytes / 1024).toFixed(1)} KB)`
    );
    for (const issue of res.issues) {
      const color = issue.severity === "error" ? "31" : "33";
      console.log(`  ${fmt(color, issue.severity.toUpperCase())} [${issue.code}] ${issue.message}`);
    }
    if (!res.githubSafe) process.exit(1);
    return;
  }

  if (cmd === "repo") {
    const target = positionals[1] || ".";
    const rawPreset = (values.preset || "architecture").toLowerCase();
    if (rawPreset !== "architecture" && rawPreset !== "stack-card") {
      console.error(`${fmt("31", "Error:")} Unknown preset "${rawPreset}". Use "architecture" or "stack-card".`);
      process.exit(1);
    }
    const preset: RepoPreset = rawPreset;
    let wpSource = "";
    let label = target;

    const ghRef = parseGitHubRepoRef(target);
    if (ghRef) {
      console.log(`${fmt("36", "Analyzing GitHub repo")} ${ghRef.owner}/${ghRef.repo}…`);
      const res = await analyzeGitHubRepo(target, { preset });
      wpSource = res.source;
      label = res.repoFullName;
    } else {
      const dirPath = path.resolve(target);
      if (!fs.existsSync(dirPath) || !fs.statSync(dirPath).isDirectory()) {
        console.error(`${fmt("31", "Error:")} Directory not found and not a valid owner/repo: ${target}`);
        process.exit(1);
      }
      const skip = new Set(["node_modules", ".git", "dist", "dist-test", "build", ".next", "coverage", "__pycache__", "target"]);
      const files: string[] = [];
      const walk = (cur: string, relBase: string, depth: number) => {
        if (depth > 4 || files.length >= 400) return;
        for (const ent of fs.readdirSync(cur, { withFileTypes: true })) {
          if (skip.has(ent.name)) continue;
          const rel = relBase ? `${relBase}/${ent.name}` : ent.name;
          if (ent.isDirectory()) walk(path.join(cur, ent.name), rel, depth + 1);
          else files.push(rel);
        }
      };
      walk(dirPath, "", 0);

      const readOpt = (name: string): string | undefined => {
        const p = path.join(dirPath, name);
        return fs.existsSync(p) && fs.statSync(p).isFile() ? fs.readFileSync(p, "utf8") : undefined;
      };
      const pkgRaw = readOpt("package.json");
      let packageJson;
      if (pkgRaw) {
        try { packageJson = JSON.parse(pkgRaw); } catch {}
      }
      wpSource = generateWirepulseFromSnapshot(
        {
          name: packageJson?.name || path.basename(dirPath),
          description: packageJson?.description,
          files,
          packageJson,
          requirementsText: readOpt("requirements.txt") || readOpt("pyproject.toml"),
          goModText: readOpt("go.mod"),
          cargoTomlText: readOpt("Cargo.toml"),
          dockerComposeText: readOpt("docker-compose.yml") || readOpt("compose.yml") || readOpt("compose.yaml"),
        },
        { preset }
      );
      label = path.basename(dirPath);
    }

    const outTarget = path.resolve(values.out || "architecture.svg");
    const outDir = path.dirname(outTarget);
    if (outDir && !fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

    if (outTarget.toLowerCase().endsWith(".wp")) {
      fs.writeFileSync(outTarget, wpSource, "utf8");
      console.log(`${fmt("32", "✔")} Generated ${fmt("36", outTarget)} from ${label}`);
    } else {
      const compiled = compileDiagram(wpSource, {
        theme: themeOverride,
        speedMultiplier: speedMul,
        showGrid,
        includeWatermark,
      });
      fs.writeFileSync(outTarget, compiled.svg, "utf8");
      console.log(
        `${fmt("32", "✔")} Generated ${fmt("36", outTarget)} from ${label} (${(compiled.validation.bytes / 1024).toFixed(1)} KB · ${fmt("32", "GitHub CSP Safe")})`
      );
    }
    return;
  }

  if (cmd === "import") {
    const input = positionals[1];
    if (!input || !fs.existsSync(input)) {
      console.error(`${fmt("31", "Error:")} Missing input file. Usage: wirepulse import <diagram.mmd|compose.yaml> [-o out.wp]`);
      process.exit(2);
    }
    const resolvedInput = path.resolve(input);
    const parsedName = path.parse(resolvedInput);
    const outWp = path.resolve(values.out || path.join(parsedName.dir, `${parsedName.name}.wp`));
    const raw = fs.readFileSync(resolvedInput, "utf8");
    const isCompose = /\.ya?ml$/i.test(parsedName.ext) || isDockerComposeSource(raw);
    const wpSource = isCompose
      ? convertComposeToWirepulse(raw, {
          title: parsedName.name.replace(/[-_]+/g, " "),
        })
      : convertMermaidToWirepulse(raw, {
          title: parsedName.name.replace(/[-_]+/g, " "),
        });
    const outDir = path.dirname(outWp);
    if (outDir && !fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(outWp, wpSource, "utf8");
    console.log(`${fmt("32", "✔")} Converted ${isCompose ? "Docker Compose" : "Mermaid"} → ${fmt("36", outWp)}`);
    console.log(`  Next: ${fmt("36", `wirepulse build ${path.basename(outWp)}`)} or ${fmt("36", `wirepulse studio --file ${path.basename(outWp)}`)}`);
    return;
  }

  if (cmd === "build") {
    const input = positionals[1];
    if (!input) {
      console.error(`${fmt("31", "Error:")} Missing input file. Usage: wirepulse build <file.wp>`);
      process.exit(2);
    }
    const outPath = path.resolve(values.out || defaultOutPath(input));
    const ok = buildOnce(
      path.resolve(input),
      outPath,
      themeOverride,
      speedMul,
      showGrid,
      includeWatermark,
      Boolean(values["light-dark"])
    );
    if (!ok) process.exit(1);
    return;
  }

  if (cmd === "watch") {
    const input = positionals[1];
    if (!input) {
      console.error(`${fmt("31", "Error:")} Missing input file. Usage: wirepulse watch <file.wp>`);
      process.exit(2);
    }
    const resolvedInput = path.resolve(input);
    const outPath = path.resolve(values.out || defaultOutPath(input));

    buildOnce(
      resolvedInput,
      outPath,
      themeOverride,
      speedMul,
      showGrid,
      includeWatermark,
      Boolean(values["light-dark"])
    );
    console.log(`${fmt("36", "Watching")} ${resolvedInput} for changes… (Ctrl+C to stop)`);

    let debounce: NodeJS.Timeout | undefined;
    fs.watch(resolvedInput, () => {
      clearTimeout(debounce);
      debounce = setTimeout(() => {
        buildOnce(
          resolvedInput,
          outPath,
          themeOverride,
          speedMul,
          showGrid,
          includeWatermark,
          Boolean(values["light-dark"])
        );
      }, 100);
    });
    return;
  }

  if (cmd === "mcp") {
    startMcpServer();
    return;
  }

  if (cmd === "extract") {
    const input = positionals[1];
    if (!input) {
      console.error(`${fmt("31", "Error:")} Missing SVG file. Usage: wirepulse extract <file.svg> [-o out.wp]`);
      process.exit(2);
    }
    const resolved = path.resolve(input);
    if (!fs.existsSync(resolved)) {
      console.error(`${fmt("31", "Error:")} File not found: ${resolved}`);
      process.exit(1);
    }
    const svg = fs.readFileSync(resolved, "utf8");
    const source = extractSourceFromSvg(svg);
    if (source === null) {
      console.error(`${fmt("31", "Error:")} No embedded wirepulse source found in ${resolved}`);
      process.exit(1);
    }
    if (values.out) {
      const outPath = path.resolve(values.out);
      fs.writeFileSync(outPath, source, "utf8");
      console.log(`${fmt("32", "Extracted")} embedded source to ${fmt("36", outPath)}`);
    } else {
      process.stdout.write(source);
    }
    return;
  }

  if (cmd === "studio") {
    const port = values.port ? Number.parseInt(values.port, 10) : 4173;
    const filePath = values.file || positionals[1];
    const running = await startStudioServer({
      port: Number.isNaN(port) ? 4173 : port,
      filePath,
      outSvgPath: values.out,
      version: VERSION,
    });

    console.log(
      `\n  ${fmt("1;36", "wirepulse studio")} ${fmt("2", `v${VERSION}`)} running at ${fmt("1;32", running.url)}`
    );
    if (filePath) {
      console.log(`  Attached file: ${fmt("36", path.resolve(filePath))} (Ctrl+S saves to disk)`);
    }
    console.log(`  Press Ctrl+C to stop.\n`);

    if (!values["no-open"]) {
      openBrowser(running.url);
    }
    return;
  }

  console.error(`${fmt("31", "Unknown command:")} ${cmd}`);
  console.log(HELP);
  process.exit(2);
}

main().catch((err) => {
  console.error(`${fmt("31", "Fatal:")} ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});

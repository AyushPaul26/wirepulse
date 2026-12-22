# wirepulse

> **Pure zero-JS animated architecture SVGs from a human-friendly DSL or local Visual Studio — built natively for GitHub `README.md`.**

[![Live Studio](https://img.shields.io/badge/▶%20Try%20Live%20Studio-rynia.github.io%2Fwirepulse-22d3ee?style=for-the-badge)](https://rynia.github.io/wirepulse/)

[![npm version](https://img.shields.io/npm/v/wirepulse.svg)](https://www.npmjs.com/package/wirepulse)
[![CI](https://github.com/Rynia/wirepulse/actions/workflows/ci.yml/badge.svg)](https://github.com/Rynia/wirepulse/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js >= 20](https://img.shields.io/badge/node-%3E%3D20-brightgreen.svg)](https://nodejs.org)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-success.svg)](#why-wirepulse)
[![GitHub CSP Safe](https://img.shields.io/badge/GitHub%20CSP-Safe%20(0%20scripts)-22d3ee.svg)](#github-readme-csp-safety)
[![Glama MCP Server](https://glama.ai/mcp/servers/Rynia/wirepulse/badges/score.svg)](https://glama.ai/mcp/servers/Rynia/wirepulse)

![AI Coding Agent & MCP Runtime — generated with wirepulse](./examples/ai-agent-mcp.svg)

*(The diagram above is a **21 KB pure SVG** compiled by `wirepulse` — zero JavaScript, zero external assets, auto-adapts to GitHub Light & Dark mode, and degrades gracefully for `prefers-reduced-motion`.)*

---

## Why `wirepulse`?

Static Mermaid/Excalidraw boxes work fine, until you want your README or docs to actually **show data moving through your architecture** like Stripe, Linear, or Vercel docs.

Existing animated diagram tools rely on **JavaScript (GSAP / React)** — which GitHub's Camo proxy strips and blocks inside `README.md`.

**`wirepulse`** compiles a clean Diagram-as-Code DSL (`.wp` or `.json`) — or edits from its built-in drag-and-drop **Visual Studio** — into **100% self-contained, zero-JS animated SVGs**:

| Feature | `wirepulse` | Mermaid / D2 | GSAP / HTML Diagram Tools |
| --- | :---: | :---: | :---: |
| **Live Animated Data Packets & Flows** | ✅ | ❌ | ✅ |
| **Works Natively Inside GitHub `README.md` (Zero JS)** | ✅ | ✅ | ❌ *(blocked by CSP)* |
| **Auto GitHub Light & Dark Mode (`prefers-color-scheme`)** | ✅ | ⚠️ | ❌ |
| **1-Click Mermaid Flowchart Import & Auto-Icons** | ✅ | — | ❌ |
| **Built-In Drag-and-Drop Visual Studio (Web + Local)** | ✅ | ❌ | ⚠️ |
| **1-Click Export to SVG, 2x PNG & Animated WebM** | ✅ | ❌ | ❌ |
| **Zero Runtime Dependencies (`npx` Cold Start < 1s)** | ✅ | ❌ | ❌ |

---

## ⚡ Generate an Animated Architecture SVG From ANY GitHub Repo in 3 Seconds

Don't even write DSL by hand — paste any public GitHub repo URL into the [**Live Studio**](https://rynia.github.io/wirepulse/) (`⚡ From GitHub Repo`), or scan your local project right from the terminal:

```bash
# Scan your current local project -> instant animated README SVG
npx wirepulse repo . -o docs/architecture.svg

# Or analyze any public GitHub repo
npx wirepulse repo Rynia/wirepulse -o docs/architecture.svg
```

`wirepulse` automatically detects frontend frameworks, API servers, AI/LLM SDKs, databases (PostgreSQL, Supabase, SQLite, MongoDB), Redis, Kafka/queues, Docker, and CI pipelines — wiring them into a clean, editable animated SVG!

For a compact GitHub profile/README tech stack card, use the `stack-card` preset:

```bash
npx wirepulse repo . -o docs/stack.svg --preset stack-card
```

---

## Let Your AI Agent Draw Your Architecture (MCP Server)

`wirepulse` ships with a **zero-dependency stdio MCP server** (`npx -y wirepulse mcp`):

### Claude Code
```bash
claude mcp add wirepulse -- npx -y wirepulse mcp
```

### Cursor / Windsurf / Antigravity (`mcp.json`)
```json
{
  "mcpServers": {
    "wirepulse": {
      "command": "npx",
      "args": ["-y", "wirepulse", "mcp"]
    }
  }
}
```

### Recommended `AGENTS.md` snippet
```md
When asked to document or diagram this repository's architecture:
1. Use the `wirepulse` MCP tools to compile a `.wp` source into a GitHub-CSP-safe SVG.
2. Validate the generated SVG (`githubSafe: true`) and commit it to `docs/architecture.svg`.
3. Keep the embedded `.wp` source intact so future updates can run `npx wirepulse extract`.
```

---

## ✨ Upgrade Mermaid Flowcharts & Docker Compose Stacks in 1 Command

Convert an existing Mermaid `flowchart` **or** a `docker-compose.yml` / `compose.yaml` file right from your terminal:

```bash
# Convert Mermaid (.mmd) or Docker Compose (.yml/.yaml) → editable .wp
npx wirepulse import architecture.mmd -o architecture.wp
npx wirepulse import compose.yaml -o stack.wp

# Or compile a Mermaid file straight into an animated zero-JS SVG!
npx wirepulse build architecture.mmd -o docs/architecture.svg
```

`wirepulse` automatically recognizes databases, caches, queues, API gateways, AI agents, browsers, and clusters — assigning crisp inline vector icons, semantic colors, and animated packet flows out of the box.

---

## Visual Studio ([Try Online](https://rynia.github.io/wirepulse/) or `npx wirepulse studio`)

Try it immediately in your browser at **[rynia.github.io/wirepulse](https://rynia.github.io/wirepulse/)** — or launch it locally with live disk saving (`Ctrl+S`):

```bash
npx wirepulse studio
```

![wirepulse Visual Studio](./docs/studio-preview.png)

- **Live Split-Pane Editor** with real-time syntax diagnostics and **7 built-in architecture templates**
- **Drag-and-Drop Node Repositioning** right on the SVG canvas (snaps cleanly to grid and updates your `.wp` code!)
- **GitHub Light / Dark Mode Live Preview** to inspect `theme: auto` before committing
- **1-Click Exports:** Pure Animated `.svg`, GitHub `<picture>` Light+Dark Markdown snippet, **2x Retina `.png`**, **Animated `.webm` video** (for X/Twitter, LinkedIn & slides), and **Shareable URLs**
- **Live Disk Sync:** Pass `--file architecture.wp` and hit `Ctrl+S` to save directly back to your repository!

---

## Quick Start (CLI)

### 1. Scaffold a Starter Diagram
```bash
npx wirepulse init architecture.wp --template microservices-kafka
npx wirepulse init backend.wp --template fastapi
```

### 2. Compile to a GitHub-Safe Animated SVG
```bash
npx wirepulse build architecture.wp -o docs/architecture.svg
```

### 3. Or Emit Explicit Light + Dark SVGs with `<picture>` Snippet
```bash
npx wirepulse build architecture.wp -o docs/architecture.svg --light-dark
```

### 4. Validate Any SVG for GitHub README / Camo Safety
```bash
npx wirepulse validate docs/architecture.svg
```

### 5. Watch Mode (Rebuild on Every Save)
```bash
npx wirepulse watch architecture.wp -o docs/architecture.svg
```

---

## AI Coding Agent Skill (Claude Code · Cursor · Codex · Antigravity)

`wirepulse` ships with an official [`SKILL.md`](SKILL.md) so AI coding agents can automatically generate, update, and CSP-validate animated architecture diagrams for any repository:

```bash
# One-command repo-to-animated-SVG via CLI
npx wirepulse repo . -o docs/architecture.svg --theme auto
```

Point your agent (Claude Code, Cursor, Codex, Antigravity, or Copilot) to [`SKILL.md`](SKILL.md) and ask: *"Generate an animated wirepulse architecture diagram for this repo and embed it in README.md."*

---

## Showcase (All Generated by `wirepulse`)

### Microservices + Kafka (`theme: midnight`)
![Microservices + Kafka](./examples/microservices-kafka.svg)

### Hybrid RAG & Vector Search (`theme: blueprint`)
![Hybrid RAG Retrieval Engine](./examples/rag-pipeline.svg)

---

## DSL Syntax (`.wp`)

```yaml
title: AI Coding Agent & MCP Runtime
subtitle: Pure zero-JS animated SVG — auto-adapts to GitHub Light & Dark mode
theme: auto          # auto | midnight | linear | blueprint | terminal | paper | catppuccin | nord | gruvbox | solarized | dracula | tokyo-night
direction: LR        # LR | TB
speed: normal        # slow | normal | fast

group client "Developer" color=cyan
group runtime "Agent Harness" color=violet
group tools "MCP Servers" color=emerald

node ide "IDE / Terminal" sub="Claude Code · Cursor" icon=terminal color=cyan group=client pulse=true
node agent "Agent Loop" sub="200k Context" icon=sparkles color=violet badge="LLM" group=runtime pulse=true
node router "MCP Router" sub="JSON-RPC 2.0" icon=cpu color=blue group=runtime
node repo "Codebase" sub="AST + Git Diffs" icon=git color=emerald group=tools
node vec "Vector Index" sub="pgvector" icon=database color=amber group=tools
node web "Web Grounding" sub="Live Docs" icon=globe color=rose group=tools

ide -> agent "prompt" flow=packet color=cyan speed=fast
agent <-> router "tools/call" flow=packet color=violet packets=2
router <-> repo "read / edit" flow=dash color=emerald
router -> vec "semantic search" flow=packet color=amber
router -> web "fetch url" flow=pulse color=rose
```

Built-in community palettes include [Catppuccin Mocha](https://catppuccin.com/palette/#mocha) (`catppuccin`), [Nord](https://www.nordtheme.com/docs/colors-and-palettes/) (`nord`), [Gruvbox Dark](https://github.com/morhetz/gruvbox#palette) (`gruvbox`), [Solarized Light](https://ethanschoonover.com/solarized/) (`solarized`), [Dracula](https://draculatheme.com/contribute) (`dracula`), and [Tokyo Night](https://github.com/folke/tokyonight.nvim) (`tokyo-night`).

### Layout, Styling & Animation Reference

- **Automatic Layered Layout:** Omit coordinates and `wirepulse` computes a clean topological layout with barycenter crossing minimization. Override any node with `col=1 row=2` (or drag it in Studio!).
- **Flow Types:** `flow=packet` (glowing moving data packets), `flow=dash` (flowing dashed wire), `flow=pulse` (traveling light wave), `flow=solid` (clean static wire).
- **Bidirectional Wires:** Use `<->` (or `bidir=true`) for two-way arrowheads and reverse-direction return packets.
- **Themes:** `auto` (adapts seamlessly to GitHub Light & Dark via `@media (prefers-color-scheme: dark)`), `midnight`, `linear`, `blueprint`, `terminal`, `paper`, `catppuccin`, `nord`, `gruvbox`, `solarized`, `dracula`, `tokyo-night`.
- **Accents:** `cyan`, `violet`, `emerald`, `amber`, `rose`, `blue`, `orange`, `slate`.
- **30 Built-In Inline Vector Icons:** `browser`, `terminal`, `server`, `database`, `bolt`, `cache`, `queue`, `shield`, `sparkles`, `ai`, `cpu`, `git`, `globe`, `cloud`, `box`, `user`, `mobile`, `code`, `lock`, `plug`, `layers`, `storage`, `chart`, `mail`, `clock`, `key`, `search`, `check`, `api`, `lambda`.

---

## GitHub Action (Auto-Compile Diagrams in CI)

Use `Rynia/wirepulse` directly in your GitHub Actions workflow to keep animated README SVGs automatically up to date and CSP-validated on every push:

```yaml
- uses: Rynia/wirepulse@v0.3.1
  with:
    input: architecture.wp       # or architecture.mmd (Mermaid!)
    output: docs/architecture.svg
    theme: auto
```

Or auto-generate an animated architecture SVG straight from your repository structure:

```yaml
- uses: Rynia/wirepulse@v0.3.1
  with:
    mode: repo
    input: .
    output: docs/architecture.svg
```

---

## Programmatic TypeScript / Node.js API

```ts
import { compileDiagram } from "wirepulse";

const { svg, errors, validation } = compileDiagram(`
title: Payment Flow
theme: auto
node web "Checkout" icon=browser color=cyan pulse=true
node api "Stripe API" icon=shield color=violet badge="TLS 1.3"
web -> api "charge" flow=packet color=cyan packets=2
`);

console.log(validation.githubSafe); // true
```

---

## GitHub README CSP Safety

Every SVG compiled by `wirepulse` is verified against strict rules:
- **Zero `<script>` tags** and **zero `on*=` event handlers**
- **Zero external URLs** (all 30 icons and CSS styles are strictly inline)
- **Frame-0 & `prefers-reduced-motion` safe** (every node, wire, arrow, and label is fully drawn at `t = 0` so static previews, PDFs, and reduced-motion browsers look razor sharp)

---

## Showcase

See real GitHub READMEs using `wirepulse` in [SHOWCASE.md](SHOWCASE.md) — using `wirepulse` in your repo? Open a 1-minute PR to add your project!

---

## Contributing (Good First Issues Open!)

Contributions are warmly welcomed! Our codebase is pure TypeScript with **zero runtime dependencies** and `npm test` runs in ~1.5 seconds.

- Pick an open **[`good first issue`](https://github.com/Rynia/wirepulse/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22)** (new color themes, architecture templates, icons, Studio shortcuts)
- Or add your repository to **[SHOWCASE.md](SHOWCASE.md)**
- Read [CONTRIBUTING.md](CONTRIBUTING.md) for quick setup instructions

```bash
git clone https://github.com/Rynia/wirepulse.git
cd wirepulse && npm install && npm test
```

## License

[MIT](LICENSE)

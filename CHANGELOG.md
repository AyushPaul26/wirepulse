# Changelog

All notable changes to `wirepulse` will be documented in this file.

## [0.5.2] - 2026-12-23

### Added
- **MCP `get_template` Tool** (PR #22 by `@shiwng`): Fetches the full `.wp` source for any built-in template ID using `getTemplateById`, returning `isError: true` with available IDs when not found.
- **Studio Keyboard Shortcuts** (PR #23 by `@shiwng`): `Esc` closes modals/copy menu, and `Cmd/Ctrl+Enter` forces an immediate re-render from the editor.
- **Extended Docker Compose Port Parsing** (PR #24 by `@briandicky09`): Supports IPv4/IPv6 host-IP short bindings (`127.0.0.1:8080:80`, `[::1]:9090:90`), protocol suffixes (`8443:443/tcp`), multi-line long-syntax port objects (`target`, `published`, `protocol`, `host_ip`), and inline flow mappings (`{ target: 5432, published: "5432" }`), plus `extractHostPort()` for accurate node badges.

### Changed
- **CI & Docs:** Dropped capacity-blocked `macos-latest` runner in favor of reliable Ubuntu (Node 20/22/24) + Windows (Node 22) matrix with `concurrency`, added Glama score badge to `README.md`, and added `.github/PULL_REQUEST_TEMPLATE.md`.

## [0.5.1] - 2026-12-22

### Added
- **Official MCP Registry Metadata:** Added `mcpName` (`io.github.Rynia/wirepulse`) to `package.json` and a `server.json` manifest targeting `npx wirepulse@0.5.1 mcp` so `wirepulse` can be listed in the Official MCP Registry.

### Fixed
- **MCP `compile_diagram` Error Guard:** Returns `isError: true` with line-numbered parse errors and skips writing `outPath` when input fails to parse.
- **Docker Compose Importer Reliability:** Properly ignores nested keys (`condition`, `restart`) in long-form `depends_on` blocks and no longer fabricates sequential edges when services omit `depends_on`.
- **CI Alignment:** CI workflow now runs `npm run contrib:check` directly to match local contributor verification.

## [0.5.0] - 2026-12-22

### Added
- **Docker Compose Importer (`wirepulse import compose.yaml`):** Zero-dependency YAML importer converting `services`, `image`, `depends_on`, and `ports` into clean `.wp` diagrams and CSP-safe animated SVGs.
- **Profile / README Stack Card Preset (`wirepulse repo . --preset stack-card`):** Generates a compact, single-group animated tech stack card ready for GitHub profile READMEs.
- **Safe `?svg=` Studio Loader & Clickable Edit Links:** Load embedded `.wp` source directly from allowlisted GitHub raw URLs (`raw.githubusercontent.com` / `gist.githubusercontent.com`) without ever injecting raw SVG into the DOM. Copy README snippets now include a clickable `[Edit this diagram in wirepulse]` link.
- **Contributor Engine (`npm run contrib:check` & Lane Issue Templates):** One-command verification of zero runtime dependencies, build/tests, and CSP safety across every template × theme pair, plus structured `lane:icon`, `lane:theme`, and `lane:importer` GitHub issue templates.
- **Community Contributions Merged:**
  - **Gruvbox Dark & Solarized Light themes** (PR #15 by `@Pybsama`)
  - **FastAPI stack template** (PR #16 by `@shiwng`)
  - **Dracula & Tokyo Night themes** (PR #17 by `@shiwng`)

## [0.4.0] - 2026-12-11

### Added
- **Zero-Dependency Built-in MCP Server (`npx wirepulse mcp`):** Pure JSON-RPC 2.0 over `stdio` so AI coding agents (Claude Code, Cursor, Antigravity, Windsurf, Codex) can directly call `compile_diagram`, `extract_source`, `list_themes`, and `list_templates` to generate and maintain animated architecture SVGs in `README.md`.
- **Self-Contained Editable SVGs — Zero Diagram Rot (`wirepulse extract <svg>`):** Every compiled SVG now embeds its original `.wp` source inside a GitHub-CSP-safe XML comment (`<!-- wirepulse:source:base64 ... -->`). Run `npx wirepulse extract diagram.svg -o diagram.wp` to recover the editable source from any exported SVG.

## [0.3.1] - 2026-12-06

### Added
- **Reusable GitHub Action (`action.yml`):** Ready for GitHub Marketplace — auto-compile `.wp`, `.mmd` (Mermaid), or local repository architectures into CSP-validated animated SVGs in CI.
- **Catppuccin Mocha & Nord Themes** (contributed by `@jamesyshd19-cmyk` in PR #5!).

## [0.3.0] - 2026-12-04

### Added
- **Auto-Generate Architecture from Any GitHub Repo or Local Folder (`⚡ From GitHub Repo` & `wirepulse repo`):** Analyzes file structure and manifests (`package.json`, `requirements.txt`, `pyproject.toml`, `go.mod`, `Cargo.toml`, `docker-compose.yml`, `Dockerfile`, `.github/workflows`) to automatically generate an editable animated `wirepulse` architecture SVG in seconds — works 100% client-side in the GitHub Pages Web Studio and locally via `npx wirepulse repo .`.

## [0.2.0] - 2026-12-04

### Added
- **Mermaid Flowchart Importer:** Convert existing Mermaid `flowchart`/`graph` diagrams into animated `wirepulse` `.wp` DSL or directly into animated SVGs (`wirepulse import <file.mmd>`, `wirepulse build <file.mmd>`, plus **"✨ Import Mermaid"** modal in Visual Studio) with automatic semantic icon and accent color inference.
- **Standalone Zero-Backend Web Studio for GitHub Pages (`docs/index.html`):** Full client-side studio compiled to native ES modules (`npm run build:pages`) with automated GitHub Pages deployment workflow (`.github/workflows/pages.yml`).
- Browser-compatible `TextEncoder` byte sizing in `validateSvg` so the entire core compiler runs identically in browsers and Node.js.

## [0.1.0] - 2026-12-04

### Added
- Human-friendly `.wp` Diagram-as-Code DSL parser and JSON spec parser with line-numbered diagnostics.
- Hybrid automatic topological layered layout engine (cycle-safe, barycenter crossing reduction) with explicit `col`/`row` overrides and group/cluster bounding boxes.
- Pure zero-JS animated SVG compiler supporting flowing packets (`<animateMotion>`), animated dashes, pulse waves, bidirectional traffic, glowing active node LEDs, floating metric badges, 30 inline vector icons, 6 themes (`auto`, `midnight`, `linear`, `blueprint`, `terminal`, `paper`), automatic GitHub Dark/Light mode (`prefers-color-scheme`), and `prefers-reduced-motion` support.
- Local-first interactive **Visual Studio** (`npx wirepulse studio`) with live editor, drag-and-drop grid snapping, GitHub Light/Dark preview switcher, 6 real-world templates, shareable hash URLs, and 1-click SVG, 2x PNG, and animated WebM export.
- GitHub README / Camo CSP validator (`wirepulse validate`) and CLI workflow (`init`, `build`, `build --light-dark`, `watch`, `studio`, `templates`).
- Zero runtime dependencies and full TypeScript programmatic SDK.

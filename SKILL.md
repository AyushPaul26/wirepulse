---
name: wirepulse
description: Generate pure zero-JS, GitHub-CSP-safe animated architecture SVGs for README.md files from a .wp DSL, Mermaid flowchart (.mmd), or any repository directory. Use when the user asks to create, update, or animate an architecture diagram for a GitHub README or docs.
---

# wirepulse — Animated Architecture SVGs for GitHub READMEs

Use `wirepulse` (MIT, zero runtime dependencies) to compile clean `.wp` specs, Mermaid flowcharts, or local/GitHub repositories into pure CSS-animated SVGs that work natively inside GitHub `README.md` files with automatic Light/Dark mode (`@media (prefers-color-scheme: dark)`).

## Quick CLI Workflows

### 1. Auto-generate from the current repository
```bash
npx wirepulse repo . -o docs/architecture.svg --theme auto
```

### 2. Compile a `.wp` DSL file
```bash
npx wirepulse build architecture.wp -o docs/architecture.svg --theme auto
```

### 3. Convert an existing Mermaid flowchart (`.mmd`)
```bash
npx wirepulse import diagram.mmd -o docs/architecture.svg --theme auto
```

### 4. Validate GitHub CSP safety (zero `<script>`, zero `on*=`, zero external URLs)
```bash
npx wirepulse validate docs/architecture.svg
```

### 5. Launch the local interactive Visual Studio
```bash
npx wirepulse studio
```

## Minimal `.wp` DSL Reference

```text
title: My System Architecture
theme: auto
direction: LR

group core "Backend" color=emerald

node web "Web App" sub="Next.js" icon=browser color=cyan pulse=true
node api "API" sub="Node.js" icon=server color=violet group=core
node db "Postgres" sub="Primary" icon=database color=emerald group=core

web -> api "HTTPS" flow=packet color=cyan speed=fast
api <-> db "SQL" flow=dash color=emerald
```

- **Themes:** `auto`, `midnight`, `linear`, `blueprint`, `terminal`, `paper`, `catppuccin`, `nord`, `gruvbox`, `solarized`
- **Flow types:** `packet`, `dash`, `pulse`, `solid`
- **Embed in `README.md`:**
```markdown
![Architecture](./docs/architecture.svg)
```

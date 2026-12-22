---
name: "Lane: Importer / Fixture"
about: "Add or improve a config importer or fixture (2–3 h, help wanted)"
title: "feat(import): support <format> importer or fixture"
labels: ["help wanted", "lane:importer"]
---

**Lane:** `importer`
**Estimated time:** 2–3 hours
**Level:** `help wanted`

### What and why
<!-- e.g. "Add a fixture for multi-service Docker Compose files with named volumes and networks." -->

### Architecture boundary
Keep importers pure and zero-dependency:
`<raw config> -> normalized .wp DSL -> compileDiagram() -> CSP-safe SVG`

### Files to touch
- `src/<importer>.ts` (or extend `src/compose.ts` / `src/mermaid.ts`)
- `test/wirepulse.test.ts` (add at least 2 realistic input fixtures + assertions)

### Definition of done
- [ ] Clear error message for invalid/empty input
- [ ] At least 2 unit test fixtures passing
- [ ] Zero new runtime dependencies
- [ ] `npm run contrib:check` passes cleanly

### Claim it
Comment **"I'll take this"** and I'll assign it. I review within 24h and merge within 72h!

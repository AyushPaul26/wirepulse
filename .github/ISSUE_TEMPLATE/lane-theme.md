---
name: "Lane: New Theme"
about: "Add a community color palette theme (30–60 min, great first PR)"
title: "feat(themes): add <theme-name> theme"
labels: ["good first issue", "lane:theme"]
---

**Lane:** `theme`
**Estimated time:** 30–60 minutes
**Level:** `good first issue`

### What and why
<!-- e.g. "Add the Everforest Dark palette so fans can match their README theme." -->

### Files to touch
- `src/types.ts` (add theme id to `ThemeName`)
- `src/themes.ts` (add palette object and register in `THEME_NAMES`)
- `THIRD_PARTY_LICENSES.md` (if derived from a third-party palette, add attribution link)
- `test/wirepulse.test.ts` (add a test entry verifying background/foreground & CSP safety)
- Run `npm run build:pages` to refresh `docs/app/themes.js` and `docs/index.html`

### Definition of done
- [ ] Readable text contrast in the rendered SVG
- [ ] Attribution added in `THIRD_PARTY_LICENSES.md` if applicable
- [ ] Zero new runtime dependencies
- [ ] `npm run contrib:check` passes cleanly

### Claim it
Comment **"I'll take this"** and I'll assign it. I review within 24h and merge within 72h!

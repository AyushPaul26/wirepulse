---
name: "Lane: New Icon"
about: "Add a crisp inline 24x24 vector icon (15–30 min, great first PR)"
title: "feat(icons): add <icon-name> icon"
labels: ["good first issue", "lane:icon"]
---

**Lane:** `icon`
**Estimated time:** 15–30 minutes
**Level:** `good first issue`

### What and why
<!-- One sentence: e.g. "Add a redis icon so cache-layer diagrams look sharper." -->

### Files to touch
- `src/icons.ts` (add 24×24 single-stroke icon path using `currentColor`)
- `README.md` (update icon count & list)

### How to start (5 minutes)
```bash
git clone https://github.com/Rynia/wirepulse && cd wirepulse
npm install
npm run contrib:check
```

### Definition of done
- [ ] ViewBox `0 0 24 24`, single color (`currentColor`), crisp at 18–24 px, < 1 KB
- [ ] No external URLs, scripts, or inline base64 images
- [ ] Zero new runtime dependencies
- [ ] `npm run contrib:check` passes cleanly

### Claim it
Comment **"I'll take this"** and I'll assign it. I review within 24h and merge within 72h!

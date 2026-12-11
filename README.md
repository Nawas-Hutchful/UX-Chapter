# UX Chapter · 2026 Wrap

An interactive, scroll-driven 3D year-in-review for the UX Chapter. The build spec is [docs/SPEC.md](docs/SPEC.md).

## Develop

```sh
npm install
npm run dev      # http://localhost:5173/UX-Chapter/
npm test
npm run build
```

All copy, stats and photos live in [src/content/wrap-2026.json](src/content/wrap-2026.json).

## Deploy

Pushing to `main` runs `.github/workflows/deploy.yml`, which tests, builds and publishes `dist/` to GitHub Pages. In the repo settings, set **Pages → Source** to **GitHub Actions** once.

## Status

- **Milestone 1 (scaffold and deploy):** done. The memory-rewind intro plays on every visit and refresh, ending on the closed door with the hero title above it.
- **The hall (milestones 3–4, first pass):** the intro rewinds through a dark exhibition hall (wood-clad curved soffit, LED lines, golden alcove, lounge chairs, reflective floor) and out through the door. Click, scroll or press Enter on the door to open it and walk in. Scroll, swipe or use the arrow keys to walk a set path: past the memory-lab counter with 8 tablets, past the exit at the back, round to the white wall screen. Click a tablet to step up to it, click again to open its memory card. The wall screen opens "2026 at a glance". Near the back a "Use the exit" button walks you out to the end screen, with "Replay the year" to return to the door. Esc steps back. Move the pointer (or swipe sideways) to look around. Scroll back past the entrance to walk out; the door swings shut behind you.
- The door face is temporarily the inspiration photo (`public/textures/door-reference.webp`). Milestone 2 replaces it with PBR wood plus the carved text and grooves.
- The wood grain is drawn in code; no texture packs are downloaded.
- Memory cards, tablet screens and the prints in the alcove are generated from the content file until team-approved photos are added.

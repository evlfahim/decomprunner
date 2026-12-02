# DecompRunner

> A browser runner where every tileset and source-port quirk changes the physics, so chasing fidelity to the original game is the core gameplay loop.

Task: DecompRunner: browser runner through decompiled game maps where tileset fidelity and source-port accuracy shape movement; better than generic runners by making source-port accuracy the mechanic #game #web _(idea from Jarvis)_

## Why it is better than what exists
- Generic endless runners that treat maps as decoration
- Tile-only platformers that ignore source-port movement rules
- Decompilation viewers that show code but no playable accuracy feedback

## Features
- Import decompiled map JSON plus tileset metadata
- Tileset fidelity score per tile, collision, and animation
- Source-port accuracy meter for gravity, jump, run speed, and input timing
- Movement changes when fidelity drops: coyote time, jump cut, friction, and tile-edge rules
- Checkpoint and replay system with accuracy-weighted scoring
- Plugin API for custom tilesets, ports, and scoring rules

## Stack
TypeScript + Vite + Canvas, Node/Vitest for tests, plain web build, no paid services

## Becoming a plugin
Keep src/core pure TypeScript with no DOM/canvas imports; expose DecompRunnerCore, map loader, physics, fidelity, and scoring as an npm-style package; UI is a thin adapter that can be replaced by a browser extension, game shell, or Sentry workshop plugin manifest.

## Steps
- [x] 1. Scaffold project: npm create vite@latest decomp-runner -- --template vanilla-ts; add vitest and run npm test
- [x] 2. Add src/core/types.ts and src/core/map.ts for map/tileset/port data; add unit tests and run npx vitest run
- [x] 3. Implement tileset loader and fidelity scoring in src/core/fidelity.ts; test with a fixture map and run npx vitest run
- [x] 4. Implement source-port physics in src/core/physics.ts (gravity, jump, run, coyote, friction); test against fixture port and run npx vitest run
- [x] 5. Implement runner loop and collision in src/core/runner.ts; test deterministic stepping and run npx vitest run
- [x] 6. Add accuracy meter and checkpoint scoring in src/core/scoring.ts; test edge cases and run npx vitest run
- [x] 7. Build Canvas UI in src/ui/app.ts that only calls core APIs; add a smoke test and run npm run build
- [x] 8. Add keyboard/touch input adapter in src/ui/input.ts; verify with a manual run via npm run dev
- [x] 9. Add replay recording/playback in src/core/replay.ts; test round-trip and run npx vitest run
- [x] 10. Add plugin manifest and loader in src/core/plugin.ts; test a sample plugin and run npx vitest run
- [x] 11. Add fixture maps and a fidelity report generator in src/core/report.ts; run npx vitest run and npm run report
- [x] 12. Write README.md with how to run locally, how to test, and how to wrap src/core as a plugin; final check npm test && npm run build
- [x] 13. Guard the 'in' check in createGame (or call loadMap before inspecting data) so raw JSON strings/non-objects don't throw a raw TypeError
- [x] 14. Make scripts/report.ts catch file/JSON errors and print a clean message instead of a stack trace
- [ ] 15. Scale gravity/jump/run in effectivePort/accuracyMeter by fidelity so the HUD reflects all four accuracy dimensions
- [ ] 16. Fix README touch-zone docs to match zoneFor() boundaries and remove unused template cruft (counter.ts, .counter CSS); also handle empty maps in mapFidelity

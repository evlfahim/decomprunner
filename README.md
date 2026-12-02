# DecompRunner

A browser runner where every tileset and source-port quirk changes the physics — chasing fidelity to the original game is the core gameplay loop.

![Desktop](docs/screenshots/desktop.png)

![Mobile](docs/screenshots/mobile.png)

DecompRunner loads a decompiled game map (tiles + tileset metadata + a source-port movement spec) and plays it as a runner. Tileset fidelity (per-tile score, collision, animation) and source-port accuracy (gravity, jump, run speed, input timing) directly shape the movement: coyote time, jump cut, friction, and tile-edge rules all degrade as fidelity drops.

## Why it is better

| Alternative | What it lacks | DecompRunner |
| --- | --- | --- |
| Generic endless runners | Maps are decoration | Map fidelity changes physics every frame |
| Tile-only platformers | Ignore source-port movement rules | Gravity, jump, run speed, input timing are scored and applied |
| Decompilation viewers | Show code, no playable feedback | Accuracy meter + checkpoint scoring give playable feedback |

## Features

- Import decompiled map JSON plus tileset metadata
- Tileset fidelity score per tile, collision, and animation
- Source-port accuracy meter for gravity, jump, run speed, and input timing
- Movement changes when fidelity drops: coyote time, jump cut, friction, and tile-edge rules
- Checkpoint and replay system with accuracy-weighted scoring
- Plugin API for custom tilesets, ports, and scoring rules

## Install and run

```sh
npm install
npm run dev      # Vite dev server
npm run build    # type-check + production build
npm run preview  # preview the production build
```

Open the printed URL (default http://localhost:5173). Keyboard: Arrows/WASD to move, Space/Up/W to jump, R to reset, X to respawn. Touch: left 40% to move left, middle 20% to jump, right 40% to move right.

## Tests

```sh
npm test         # vitest run (full suite)
npm run test:watch
```

## Fidelity report

```sh
npm run report                          # prints reports for both fixture maps
npx vite-node scripts/report.ts fixtures/overworld.json   # one map
```

## How it works

- `src/core/` — pure TypeScript, no DOM/canvas imports. Types, map loader, fidelity scoring, physics, runner, scoring, replay, plugin API, report generator.
- `src/ui/` — thin Canvas adapter (`app.ts`) and input adapter (`input.ts`) that only call core APIs.
- `fixtures/` — sample decompiled maps (`overworld.json`, `rough-port.json`).

### Core API overview

- `loadMap(raw)` / `parseDecompiledMap(raw)` — validate and load a map.
- `mapFidelity(map, tileset)` — per-tile fidelity breakdown.
- `effectivePort(port, fidelity)` — movement rules adjusted by fidelity.
- `Runner` — deterministic fixed-timestep stepping with collision and checkpoints.
- `accuracyMeter(port, fidelity)`, `checkpointScore(...)`, `runScore(...)` — accuracy and scoring.
- `ReplayRecorder` / `replay(data, frames)` — record and replay runs.
- `loadPlugin(raw)`, `applyPlugin(plugin, data)`, `pluginScore(plugin, ctx)` — plugin API.
- `buildReport(raw)`, `formatReport(report)`, `reportToJson(report)` — fidelity reports.

## Becoming a plugin

`src/core` is dependency-free pure TypeScript. To expose it as an npm-style package:

1. Point an `exports` entry at `src/core/index.ts` (or add a small barrel that re-exports the modules above).
2. Keep imports inside `src/core` relative and DOM-free.
3. Consumers import the core directly, e.g. `import { loadMap, Runner } from 'decomp-runner/core'`.

Plugins are plain manifests (`{ name, version, description?, hooks }`) validated by `loadPlugin`. Hooks: `adjustPort`, `adjustTileset`, `score`. Apply them with `applyPlugin` before running, and use `pluginScore` for custom scoring. See `samplePlugin` in `src/core/plugin.ts` and `src/core/plugin.test.ts` for examples.

```ts
import { loadMap, applyPlugin, samplePlugin } from './src/core/plugin'
const data = loadMap(raw)
const adjusted = applyPlugin(samplePlugin, data)
```

The UI is intentionally a thin adapter, so it can be replaced by a browser extension, game shell, or Sentry workshop plugin manifest without touching core.

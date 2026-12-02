# Changelog

## 0.1.0

Initial release.

- Decompiled map import (tiles + tileset metadata + source-port movement spec)
- Tileset fidelity scoring per tile, collision, and animation
- Source-port accuracy meter: gravity, jump, run speed, input timing
- Fidelity-scaled movement: coyote time, jump cut, friction, tile-edge rules
- Deterministic runner loop with collision and checkpoints
- Accuracy-weighted checkpoint scoring and replay recording/playback
- Plugin API (`loadPlugin`, `applyPlugin`, `pluginScore`) for custom tilesets, ports, and scoring rules
- Canvas UI (desktop + mobile) with keyboard and touch input
- Fidelity report generator (`npm run report`)

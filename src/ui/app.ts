/**
 * Canvas UI adapter for DecompRunner.
 * Only calls core APIs (Runner, scoring, fidelity) — no physics/map logic here.
 */
import { Runner } from '../core/runner'
import { accuracyMeter, runScore, type CheckpointRecord } from '../core/scoring'
import { loadMap } from '../core/fidelity'
import { parseDecompiledMap } from '../core/map'
import type { DecompiledMap, LoadedMap } from '../core/types'

export interface UiView {
  x: number
  y: number
  vx: number
  vy: number
  onGround: boolean
  time: number
  distance: number
  checkpointsReached: number
  finished: boolean
  dead: boolean
  fidelity: number
  accuracy: number
  score: number
}

export interface CanvasLike {
  width: number
  height: number
  getContext(kind: '2d'): CanvasRenderingContext2D | null
}

/** Minimal fixture map used when no external map is provided. */
export const DEMO_MAP: DecompiledMap = parseDecompiledMap({
  map: {
    name: 'demo-map', width: 60, height: 12,
    tiles: (() => {
      const t: number[] = new Array(60 * 12).fill(-1)
      for (let x = 0; x < 60; x++) { t[10 * 60 + x] = 1; t[11 * 60 + x] = 1 }
      return t
    })(),
    spawn: { x: 1, y: 9 },
    checkpoints: [{ x: 20, y: 9 }, { x: 40, y: 9 }],
  },
  tileset: {
    name: 'demo-tileset', tileSize: 32,
    tileFidelity: { '1': 0.85 },
    collision: { '1': true, '0': false },
    animFrames: { '1': 2 },
  },
  port: {
    name: 'demo-port', gravity: 0.6, jumpVelocity: 9, runSpeed: 3,
    coyoteTime: 0.1, jumpCut: 0.5, friction: 0.8, jumpBuffer: 0.12,
  },
})

export interface Game {
  runner: Runner
  view: () => UiView
  step: (dt: number, input?: import('../core/physics').PhysicsInput) => UiView
  draw: () => void
  reset: () => void
  respawn: () => void
}

export function createGame(canvas: CanvasLike, data: DecompiledMap | LoadedMap | unknown = DEMO_MAP): Game {
  const loaded =
    typeof data === 'object' && data !== null && !Array.isArray(data) && 'fidelity' in data
      ? (data as LoadedMap)
      : loadMap(data)
  const runner = new Runner(loaded, loaded.fidelity)
  const checkpoints: CheckpointRecord[] = []

  const ctx = canvas.getContext('2d')

  function view(): UiView {
    const s = runner.state
    const meter = accuracyMeter(runner.port, runner.fidelity)
    const score = runScore(checkpoints, s.distance, runner.fidelity)
    return {
      x: s.x, y: s.y, vx: s.vx, vy: s.vy, onGround: s.onGround,
      time: s.time, distance: s.distance, checkpointsReached: s.checkpointsReached,
      finished: s.finished, dead: s.dead,
      fidelity: runner.fidelity, accuracy: meter.overall, score,
    }
  }

  function step(dt: number, input?: import('../core/physics').PhysicsInput): UiView {
    runner.step(dt, input)
    for (const ev of runner.drainEvents()) {
      if (ev.type === 'checkpoint') checkpoints.push({ index: checkpoints.length, time: ev.time })
    }
    return view()
  }

  function draw(): void {
    if (!ctx) return
    const tile = loaded.tileset.tileSize
    const w = canvas.width
    const h = canvas.height
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = '#0d1117'
    ctx.fillRect(0, 0, w, h)

    // Camera follows player
    const camX = Math.max(0, Math.min(runner.player.x - w / 2, loaded.map.width * tile - w))

    // Tiles
    for (let ty = 0; ty < loaded.map.height; ty++) {
      for (let tx = 0; tx < loaded.map.width; tx++) {
        const id = loaded.map.tiles[ty * loaded.map.width + tx]
        if (id < 0) continue
        const sx = tx * tile - camX
        const sy = ty * tile
        if (sx + tile < 0 || sx > w) continue
        const fid = loaded.tileset.tileFidelity?.[String(id)] ?? 0.5
        const shade = Math.round(40 + fid * 80)
        ctx.fillStyle = `rgb(${shade}, ${shade + 30}, ${shade + 60})`
        ctx.fillRect(sx, sy, tile - 1, tile - 1)
      }
    }

    // Checkpoints
    for (const cp of loaded.map.checkpoints ?? []) {
      const sx = cp.x * tile - camX
      const sy = cp.y * tile
      if (sx < -tile || sx > w) continue
      ctx.fillStyle = '#f0b429'
      ctx.fillRect(sx + tile / 2 - 2, sy, 4, tile)
    }

    // Player
    const px = runner.player.x - camX
    const py = runner.player.y
    ctx.fillStyle = '#58d68d'
    ctx.fillRect(px, py, tile, tile)

    // HUD
    const v = view()
    ctx.fillStyle = '#e6edf3'
    ctx.font = '14px monospace'
    ctx.fillText(`fidelity ${(v.fidelity * 100).toFixed(0)}%  accuracy ${(v.accuracy * 100).toFixed(0)}%  score ${v.score}`, 8, 20)
    ctx.fillText(`dist ${Math.round(v.distance)}  cps ${v.checkpointsReached}  t ${v.time.toFixed(1)}s`, 8, 38)
    if (v.dead) { ctx.fillStyle = '#ff6b6b'; ctx.fillText('DEAD — press R', 8, 60) }
    if (v.finished) { ctx.fillStyle = '#58d68d'; ctx.fillText('FINISHED', 8, 60) }
  }

  function reset(): void {
    runner.reset()
    checkpoints.length = 0
  }

  function respawn(): void {
    runner.respawn()
  }

  return { runner, view, step, draw, reset, respawn }
}

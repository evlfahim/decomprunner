import { describe, it, expect } from 'vitest'
import { Runner } from './runner'
import { parseDecompiledMap } from './map'
import { NO_INPUT } from './physics'

const fixture = {
  map: {
    name: 'runner-map', width: 20, height: 6,
    tiles: [
      -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1,
      -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1,
      -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1,
      -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1,
      -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1,
      1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
    ],
    spawn: { x: 1, y: 4 },
    checkpoints: [{ x: 8, y: 4 }, { x: 15, y: 4 }],
  },
  tileset: { name: 'ts', tileSize: 16, collision: { '1': true } },
  port: {
    name: 'port', gravity: 2000, jumpVelocity: 600, runSpeed: 150,
    coyoteTime: 0.1, jumpCut: 0.5, friction: 800, jumpBuffer: 0.12,
  },
}

const dt = 1 / 60

function setup() {
  const d = parseDecompiledMap(fixture)
  return new Runner(d, 1)
}

describe('Runner', () => {
  it('is deterministic: same inputs produce identical states', () => {
    const a = setup(); const b = setup()
    for (let i = 0; i < 120; i++) {
      const input = i % 30 === 0 ? { ...NO_INPUT, right: true, jump: true, jumpPressed: true } : { ...NO_INPUT, right: true }
      const sa = a.step(dt, input); const sb = b.step(dt, input)
      expect(sa).toEqual(sb)
    }
  })

  it('reaches checkpoints in order and emits events', () => {
    const r = setup()
    for (let i = 0; i < 600 && !r.finished; i++) r.step(dt, { ...NO_INPUT, right: true })
    expect(r.checkpointsReached).toBeGreaterThanOrEqual(1)
    const events = r.drainEvents()
    expect(events.some(e => e.type === 'checkpoint')).toBe(true)
  })

  it('finishes at the right edge', () => {
    const r = setup()
    for (let i = 0; i < 2000 && !r.finished; i++) r.step(dt, { ...NO_INPUT, right: true })
    expect(r.finished).toBe(true)
    expect(r.drainEvents().some(e => e.type === 'finish')).toBe(true)
  })

  it('dies when falling below the map', () => {
    const d = parseDecompiledMap({
      ...fixture,
      map: { ...fixture.map, tiles: fixture.map.tiles.map((t, i) => (i >= 5 * 20 && i < 6 * 20 ? -1 : t)) },
    })
    const r = new Runner(d, 1)
    for (let i = 0; i < 300 && !r.dead; i++) r.step(dt, NO_INPUT)
    expect(r.dead).toBe(true)
    expect(r.drainEvents().some(e => e.type === 'death')).toBe(true)
  })

  it('respawns at last checkpoint after death', () => {
    const r = setup()
    for (let i = 0; i < 400 && r.checkpointsReached < 1; i++) r.step(dt, { ...NO_INPUT, right: true })
    const cp = r.checkpointsReached
    expect(cp).toBeGreaterThanOrEqual(1)
    r.dead = true
    r.respawn()
    expect(r.dead).toBe(false)
    expect(r.player.x).toBeLessThan(r.map.width * r.tileset.tileSize)
  })

  it('reset restores initial state', () => {
    const r = setup()
    for (let i = 0; i < 60; i++) r.step(dt, { ...NO_INPUT, right: true })
    r.reset()
    expect(r.time).toBe(0)
    expect(r.distance).toBe(0)
    expect(r.checkpointsReached).toBe(0)
    expect(r.finished).toBe(false)
  })
})

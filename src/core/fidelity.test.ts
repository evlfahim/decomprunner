import { describe, it, expect } from 'vitest'
import { tileFidelity, collisionScore, animationScore, tileBreakdown, mapFidelity, loadMap, DEFAULT_TILE_FIDELITY } from './fidelity'
import { parseDecompiledMap } from './map'

const fixture = {
  map: {
    name: 'test-map', width: 4, height: 2,
    tiles: [1, 1, 2, 1, 0, 0, 0, 0],
    spawn: { x: 0, y: 0 },
  },
  tileset: {
    name: 'test-tileset', tileSize: 16,
    tileFidelity: { '1': 0.9, '2': 0.4 },
    collision: { '1': true, '2': true, '0': false },
    animFrames: { '1': 3 },
  },
  port: {
    name: 'test-port', gravity: 0.5, jumpVelocity: 8, runSpeed: 2,
    coyoteTime: 0.1, jumpCut: 0.5, friction: 0.8, jumpBuffer: 0.12,
  },
}

describe('tileset loader / fidelity', () => {
  it('scores known tile fidelity', () => {
    const d = parseDecompiledMap(fixture)
    expect(tileFidelity(d.tileset, 1)).toBe(0.9)
    expect(tileFidelity(d.tileset, 2)).toBe(0.4)
  })

  it('defaults missing tile fidelity', () => {
    const d = parseDecompiledMap(fixture)
    expect(tileFidelity(d.tileset, 99)).toBe(DEFAULT_TILE_FIDELITY)
  })

  it('scores collision and animation known-ness', () => {
    const d = parseDecompiledMap(fixture)
    expect(collisionScore(d.tileset, 1)).toBe(1)
    expect(collisionScore(d.tileset, 99)).toBe(DEFAULT_TILE_FIDELITY)
    expect(animationScore(d.tileset, 1)).toBe(1)
    expect(animationScore(d.tileset, 2)).toBe(DEFAULT_TILE_FIDELITY)
  })

  it('computes per-tile breakdown', () => {
    const d = parseDecompiledMap(fixture)
    const b = tileBreakdown(d.tileset, 1)
    expect(b.tile).toBe(0.9)
    expect(b.collision).toBe(1)
    expect(b.animation).toBe(1)
    expect(b.overall).toBeCloseTo(0.9 * 0.5 + 0.25 + 0.25)
  })

  it('aggregates map fidelity over non-empty cells', () => {
    const d = parseDecompiledMap(fixture)
    const f = mapFidelity(d.map, d.tileset)
    // 8 non-empty cells: three tile-1, one tile-2, four tile-0 (default fidelity)
    const expectedTile = (0.9 * 3 + 0.4 + 0.5 * 4) / 8
    expect(f.tile).toBeCloseTo(expectedTile)
    expect(f.overall).toBeGreaterThan(0)
    expect(f.overall).toBeLessThanOrEqual(1)
  })

  it('loadMap attaches overall fidelity', () => {
    const loaded = loadMap(fixture)
    expect(loaded.fidelity).toBeGreaterThan(0)
    expect(loaded.fidelity).toBeLessThanOrEqual(1)
    expect(loaded.map.name).toBe('test-map')
    expect(loaded.port.name).toBe('test-port')
  })

  it('handles empty map (all empty tiles)', () => {
    const empty = structuredClone(fixture)
    empty.map.tiles = new Array(8).fill(-1)
    const loaded = loadMap(empty)
    expect(loaded.fidelity).toBe(0)
  })
})

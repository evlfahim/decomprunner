import { describe, it, expect } from 'vitest'
import { parseDecompiledMap, parseMapData, parseTileset, parsePort, getTile, isSolid, MapParseError } from './map'

const fixture = {
  map: {
    name: 'test-map', width: 4, height: 2,
    tiles: [1, 1, 1, 1, 0, 0, 0, 0],
    spawn: { x: 0, y: 0 },
    checkpoints: [{ x: 2, y: 0 }],
  },
  tileset: {
    name: 'test-tileset', tileSize: 16,
    tileFidelity: { '1': 0.9 },
    collision: { '1': true, '0': false },
    animFrames: { '1': 3 },
  },
  port: {
    name: 'test-port', gravity: 0.5, jumpVelocity: 8, runSpeed: 2,
    coyoteTime: 0.1, jumpCut: 0.5, friction: 0.8, jumpBuffer: 0.12,
  },
}

describe('parseDecompiledMap', () => {
  it('parses a valid fixture', () => {
    const d = parseDecompiledMap(fixture)
    expect(d.map.name).toBe('test-map')
    expect(d.map.tiles).toHaveLength(8)
    expect(d.tileset.tileSize).toBe(16)
    expect(d.port.gravity).toBe(0.5)
    expect(d.map.checkpoints).toEqual([{ x: 2, y: 0 }])
  })

  it('rejects bad tile count', () => {
    const bad = structuredClone(fixture)
    bad.map.tiles = [1, 1]
    expect(() => parseDecompiledMap(bad)).toThrow(MapParseError)
  })

  it('rejects out-of-bounds spawn', () => {
    const bad = structuredClone(fixture)
    bad.map.spawn = { x: 99, y: 0 }
    expect(() => parseMapData(bad.map)).toThrow(MapParseError)
  })

  it('rejects fidelity out of range', () => {
    const bad = structuredClone(fixture)
    bad.tileset.tileFidelity = { '1': 1.5 }
    expect(() => parseTileset(bad.tileset)).toThrow(MapParseError)
  })

  it('rejects negative port values', () => {
    const bad = structuredClone(fixture)
    bad.port.gravity = -1
    expect(() => parsePort(bad.port)).toThrow(MapParseError)
  })

  it('rejects non-integer tile ids', () => {
    const bad = structuredClone(fixture)
    bad.map.tiles[0] = 1.5
    expect(() => parseMapData(bad.map)).toThrow(MapParseError)
  })
})

describe('getTile / isSolid', () => {
  const d = parseDecompiledMap(fixture)
  it('reads tiles and handles out of bounds', () => {
    expect(getTile(d.map, 0, 0)).toBe(1)
    expect(getTile(d.map, -1, 0)).toBe(-1)
    expect(getTile(d.map, 99, 0)).toBe(-1)
  })
  it('uses collision map, defaulting to solid', () => {
    expect(isSolid(d.map, d.tileset, 0, 0)).toBe(true)
    expect(isSolid(d.map, d.tileset, 0, 1)).toBe(false)
    expect(isSolid(d.map, d.tileset, 0, 0)).toBe(true)
  })
})

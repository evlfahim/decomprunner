import type { DecompiledMap, MapData, PortSpec, TilesetMeta } from './types'

export class MapParseError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'MapParseError'
  }
}

function assertFinite(n: unknown, field: string): asserts n is number {
  if (typeof n !== 'number' || !Number.isFinite(n)) {
    throw new MapParseError(`${field} must be a finite number`)
  }
}

export function parseMapData(raw: unknown): MapData {
  if (typeof raw !== 'object' || raw === null) throw new MapParseError('map must be an object')
  const m = raw as Record<string, unknown>
  if (typeof m.name !== 'string' || !m.name) throw new MapParseError('map.name required')
  assertFinite(m.width, 'map.width'); assertFinite(m.height, 'map.height')
  const width = m.width as number, height = m.height as number
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) {
    throw new MapParseError('map.width/height must be positive integers')
  }
  if (!Array.isArray(m.tiles) || m.tiles.length !== width * height) {
    throw new MapParseError('map.tiles must be an array of width*height entries')
  }
  for (const t of m.tiles) {
    if (typeof t !== 'number' || !Number.isInteger(t)) throw new MapParseError('tile ids must be integers')
  }
  const spawn = m.spawn as Record<string, unknown> | undefined
  if (!spawn || typeof spawn !== 'object') throw new MapParseError('map.spawn required')
  assertFinite(spawn.x, 'map.spawn.x'); assertFinite(spawn.y, 'map.spawn.y')
  if (spawn.x < 0 || spawn.x >= width || spawn.y < 0 || spawn.y >= height) {
    throw new MapParseError('map.spawn out of bounds')
  }
  const checkpoints = Array.isArray(m.checkpoints)
    ? m.checkpoints.map((c, i) => {
        const cp = c as Record<string, unknown>
        assertFinite(cp?.x, `map.checkpoints[${i}].x`); assertFinite(cp?.y, `map.checkpoints[${i}].y`)
        if (cp.x < 0 || cp.x >= width || cp.y < 0 || cp.y >= height) {
          throw new MapParseError(`map.checkpoints[${i}] out of bounds`)
        }
        return { x: cp.x, y: cp.y }
      })
    : undefined
  return { name: m.name, width, height, tiles: [...m.tiles], spawn: { x: spawn.x, y: spawn.y }, checkpoints }
}

export function parseTileset(raw: unknown): TilesetMeta {
  if (typeof raw !== 'object' || raw === null) throw new MapParseError('tileset must be an object')
  const t = raw as Record<string, unknown>
  if (typeof t.name !== 'string' || !t.name) throw new MapParseError('tileset.name required')
  assertFinite(t.tileSize, 'tileset.tileSize')
  if (t.tileSize <= 0) throw new MapParseError('tileset.tileSize must be positive')
  const tileFidelity: Record<string, number> = {}
  if (t.tileFidelity !== undefined) {
    if (typeof t.tileFidelity !== 'object' || t.tileFidelity === null) throw new MapParseError('tileset.tileFidelity must be an object')
    for (const [k, v] of Object.entries(t.tileFidelity as Record<string, unknown>)) {
      assertFinite(v, `tileset.tileFidelity[${k}]`)
      if (v < 0 || v > 1) throw new MapParseError(`tileset.tileFidelity[${k}] must be 0..1`)
      tileFidelity[k] = v
    }
  }
  const collision: Record<string, boolean> = {}
  if (t.collision !== undefined) {
    if (typeof t.collision !== 'object' || t.collision === null) throw new MapParseError('tileset.collision must be an object')
    for (const [k, v] of Object.entries(t.collision as Record<string, unknown>)) {
      if (typeof v !== 'boolean') throw new MapParseError(`tileset.collision[${k}] must be boolean`)
      collision[k] = v
    }
  }
  const animFrames: Record<string, number> = {}
  if (t.animFrames !== undefined) {
    if (typeof t.animFrames !== 'object' || t.animFrames === null) throw new MapParseError('tileset.animFrames must be an object')
    for (const [k, v] of Object.entries(t.animFrames as Record<string, unknown>)) {
      assertFinite(v, `tileset.animFrames[${k}]`)
      if (!Number.isInteger(v) || v < 1) throw new MapParseError(`tileset.animFrames[${k}] must be a positive integer`)
      animFrames[k] = v
    }
  }
  return { name: t.name, tileSize: t.tileSize, tileFidelity, collision, animFrames }
}

export function parsePort(raw: unknown): PortSpec {
  if (typeof raw !== 'object' || raw === null) throw new MapParseError('port must be an object')
  const p = raw as Record<string, unknown>
  if (typeof p.name !== 'string' || !p.name) throw new MapParseError('port.name required')
  const num = (k: string, min: number): number => {
    assertFinite(p[k], `port.${k}`)
    if (p[k] < min) throw new MapParseError(`port.${k} must be >= ${min}`)
    return p[k] as number
  }
  return {
    name: p.name,
    gravity: num('gravity', 0),
    jumpVelocity: num('jumpVelocity', 0),
    runSpeed: num('runSpeed', 0),
    coyoteTime: num('coyoteTime', 0),
    jumpCut: num('jumpCut', 0),
    friction: num('friction', 0),
    jumpBuffer: num('jumpBuffer', 0),
  }
}

export function parseDecompiledMap(raw: unknown): DecompiledMap {
  if (typeof raw !== 'object' || raw === null) throw new MapParseError('decompiled map must be an object')
  const r = raw as Record<string, unknown>
  return {
    map: parseMapData(r.map),
    tileset: parseTileset(r.tileset),
    port: parsePort(r.port),
  }
}

export function getTile(map: MapData, x: number, y: number): number {
  if (x < 0 || y < 0 || x >= map.width || y >= map.height) return -1
  return map.tiles[y * map.width + x]
}

export function isSolid(map: MapData, tileset: TilesetMeta, x: number, y: number): boolean {
  const id = getTile(map, x, y)
  if (id < 0) return false
  const c = tileset.collision?.[String(id)]
  if (c !== undefined) return c
  return true // default: any non-empty tile is solid
}

import type { DecompiledMap, LoadedMap, MapData, TilesetMeta } from './types'
import { parseDecompiledMap, getTile } from './map'

export const DEFAULT_TILE_FIDELITY = 0.5

/** Score 0..1 for a single tile id. Missing entry → DEFAULT_TILE_FIDELITY. */
export function tileFidelity(tileset: TilesetMeta, id: number): number {
  const v = tileset.tileFidelity?.[String(id)]
  return v === undefined ? DEFAULT_TILE_FIDELITY : v
}

/** Collision known-ness: 1 if explicit collision entry exists, else 0.5. */
export function collisionScore(tileset: TilesetMeta, id: number): number {
  return tileset.collision?.[String(id)] === undefined ? DEFAULT_TILE_FIDELITY : 1
}

/** Animation known-ness: 1 if animFrames entry exists, else 0.5. */
export function animationScore(tileset: TilesetMeta, id: number): number {
  return tileset.animFrames?.[String(id)] === undefined ? DEFAULT_TILE_FIDELITY : 1
}

export interface FidelityBreakdown {
  tile: number
  collision: number
  animation: number
  overall: number
}

/** Per-tile breakdown for a single tile id. */
export function tileBreakdown(tileset: TilesetMeta, id: number): FidelityBreakdown {
  const tile = tileFidelity(tileset, id)
  const collision = collisionScore(tileset, id)
  const animation = animationScore(tileset, id)
  return { tile, collision, animation, overall: (tile * 0.5 + collision * 0.25 + animation * 0.25) }
}

/** Aggregate fidelity over all non-empty cells of the map. */
export function mapFidelity(map: MapData, tileset: TilesetMeta): FidelityBreakdown {
  let tile = 0, collision = 0, animation = 0, n = 0
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const id = getTile(map, x, y)
      if (id < 0) continue
      const b = tileBreakdown(tileset, id)
      tile += b.tile; collision += b.collision; animation += b.animation; n++
    }
  }
  if (n === 0) return { tile: 0, collision: 0, animation: 0, overall: 0 }
  const t = tile / n, c = collision / n, a = animation / n
  return { tile: t, collision: c, animation: a, overall: t * 0.5 + c * 0.25 + a * 0.25 }
}

/** Load and validate a decompiled map, attaching an overall fidelity score. */
export function loadMap(raw: unknown): LoadedMap {
  const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
  const d: DecompiledMap = parseDecompiledMap(parsed)
  const f = mapFidelity(d.map, d.tileset)
  return { ...d, fidelity: f.overall }
}

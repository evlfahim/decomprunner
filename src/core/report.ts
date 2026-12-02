/** Fidelity report generator. Pure TypeScript, no DOM. */
import type { DecompiledMap, LoadedMap } from './types'
import { loadMap } from './fidelity'
import { mapFidelity, tileBreakdown, tileFidelity, collisionScore, animationScore } from './fidelity'
import { getTile } from './map'

export interface TileReport {
  id: number
  count: number
  tile: number
  collision: number
  animation: number
  overall: number
}

export interface FidelityReport {
  mapName: string
  tilesetName: string
  portName: string
  width: number
  height: number
  nonEmptyCells: number
  uniqueTiles: number
  overall: number
  tile: number
  collision: number
  animation: number
  perTile: TileReport[]
  /** Tiles with overall fidelity below threshold. */
  lowFidelityTiles: TileReport[]
  lowFidelityThreshold: number
}

export function buildReport(raw: unknown, threshold = 0.5): FidelityReport {
  const loaded: LoadedMap = loadMap(raw)
  const { map, tileset, port } = loaded
  const counts = new Map<number, number>()
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const id = getTile(map, x, y)
      if (id < 0) continue
      counts.set(id, (counts.get(id) ?? 0) + 1)
    }
  }
  const perTile: TileReport[] = []
  for (const [id, count] of [...counts.entries()].sort((a, b) => a[0] - b[0])) {
    const b = tileBreakdown(tileset, id)
    perTile.push({ id, count, tile: b.tile, collision: b.collision, animation: b.animation, overall: b.overall })
  }
  const agg = mapFidelity(map, tileset)
  const nonEmptyCells = [...counts.values()].reduce((a, b) => a + b, 0)
  return {
    mapName: map.name,
    tilesetName: tileset.name,
    portName: port.name,
    width: map.width,
    height: map.height,
    nonEmptyCells,
    uniqueTiles: counts.size,
    overall: agg.overall,
    tile: agg.tile,
    collision: agg.collision,
    animation: agg.animation,
    perTile,
    lowFidelityTiles: perTile.filter(t => t.overall < threshold),
    lowFidelityThreshold: threshold,
  }
}

export function formatReport(report: FidelityReport): string {
  const lines: string[] = []
  lines.push(`Fidelity report: ${report.mapName}`)
  lines.push(`  tileset: ${report.tilesetName}  port: ${report.portName}`)
  lines.push(`  grid: ${report.width}x${report.height}  non-empty cells: ${report.nonEmptyCells}  unique tiles: ${report.uniqueTiles}`)
  lines.push(`  overall: ${report.overall.toFixed(3)}  tile: ${report.tile.toFixed(3)}  collision: ${report.collision.toFixed(3)}  animation: ${report.animation.toFixed(3)}`)
  lines.push('  per-tile:')
  for (const t of report.perTile) {
    lines.push(`    tile ${t.id} (x${t.count}): overall ${t.overall.toFixed(3)}  tile ${t.tile.toFixed(3)}  collision ${t.collision.toFixed(3)}  animation ${t.animation.toFixed(3)}`)
  }
  if (report.lowFidelityTiles.length > 0) {
    lines.push(`  low-fidelity tiles (< ${report.lowFidelityThreshold}): ${report.lowFidelityTiles.map(t => `${t.id} (${t.overall.toFixed(3)})`).join(', ')}`)
  } else {
    lines.push('  low-fidelity tiles: none')
  }
  return lines.join('\n')
}

export function reportToJson(report: FidelityReport): string {
  return JSON.stringify(report, null, 2)
}

export { tileFidelity, collisionScore, animationScore }
export type { DecompiledMap }

import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { buildReport, formatReport, reportToJson } from './report'

const load = (f: string) => JSON.parse(readFileSync(f, 'utf8'))

describe('fidelity report', () => {
  it('builds a report for the overworld fixture', () => {
    const r = buildReport(load('fixtures/overworld.json'))
    expect(r.mapName).toBe('overworld')
    expect(r.nonEmptyCells).toBe(24)
    expect(r.uniqueTiles).toBe(1)
    expect(r.overall).toBeGreaterThan(0.9)
    expect(r.perTile).toHaveLength(1)
    expect(r.perTile[0].id).toBe(1)
    expect(r.lowFidelityTiles).toHaveLength(0)
  })

  it('flags low-fidelity tiles in the rough-port fixture', () => {
    const r = buildReport(load('fixtures/rough-port.json'))
    expect(r.uniqueTiles).toBe(1)
    expect(r.perTile[0].id).toBe(2)
    expect(r.lowFidelityTiles.length).toBe(1)
    expect(r.lowFidelityTiles[0].id).toBe(2)
  })

  it('formats a human-readable report', () => {
    const r = buildReport(load('fixtures/overworld.json'))
    const s = formatReport(r)
    expect(s).toContain('Fidelity report: overworld')
    expect(s).toContain('per-tile')
    expect(s).toContain('low-fidelity tiles: none')
  })

  it('serializes to JSON', () => {
    const r = buildReport(load('fixtures/rough-port.json'))
    const parsed = JSON.parse(reportToJson(r))
    expect(parsed.mapName).toBe('rough-port')
    expect(parsed.perTile[0].id).toBe(2)
  })

  it('rejects invalid input', () => {
    expect(() => buildReport({ map: {} })).toThrow()
  })
})

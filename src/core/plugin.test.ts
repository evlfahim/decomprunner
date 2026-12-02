import { describe, it, expect } from 'vitest'
import { loadPlugin, applyPlugin, pluginScore, samplePlugin, PluginError } from './plugin'
import type { DecompiledMap } from './types'

const baseMap: DecompiledMap = {
  map: { name: 'm', width: 2, height: 2, tiles: [1, 1, 1, 1], spawn: { x: 0, y: 0 } },
  tileset: { name: 't', tileSize: 16, tileFidelity: { '1': 0.8 } },
  port: { name: 'p', gravity: 1000, jumpVelocity: 400, runSpeed: 200, coyoteTime: 0.1, jumpCut: 0.5, friction: 0.8, jumpBuffer: 0.1 },
}

describe('loadPlugin', () => {
  it('loads a valid plugin object', () => {
    const p = loadPlugin(samplePlugin)
    expect(p.name).toBe('sample-speed-bonus')
    expect(typeof p.hooks.adjustPort).toBe('function')
  })
  it('loads a JSON string manifest (declarative, no hooks)', () => {
    const p = loadPlugin('{"name":"json-plugin","version":"0.1.0"}')
    expect(p.name).toBe('json-plugin')
    expect(p.hooks.adjustPort).toBeUndefined()
  })
  it('rejects invalid manifests', () => {
    expect(() => loadPlugin(null)).toThrow(PluginError)
    expect(() => loadPlugin({ version: '1' })).toThrow(PluginError)
    expect(() => loadPlugin({ name: 'x' })).toThrow(PluginError)
    expect(() => loadPlugin({ name: 'x', version: '1', hooks: { adjustPort: 42 } })).toThrow(PluginError)
    expect(() => loadPlugin('not json')).toThrow(PluginError)
  })
})

describe('applyPlugin', () => {
  it('applies adjustPort and adjustTileset hooks', () => {
    const out = applyPlugin(samplePlugin, baseMap)
    expect(out.port.runSpeed).toBeCloseTo(220)
    expect(out.map).toBe(baseMap.map)
    expect(out.tileset).toBe(baseMap.tileset)
  })
  it('returns the same data when no hooks are present', () => {
    const out = applyPlugin(loadPlugin('{"name":"n","version":"1"}'), baseMap)
    expect(out.port).toBe(baseMap.port)
  })
})

describe('pluginScore', () => {
  it('returns 0 when plugin has no score hook', () => {
    expect(pluginScore(loadPlugin('{"name":"n","version":"1"}'), { checkpoints: [], distance: 0, fidelity: 1 })).toBe(0)
  })
  it('awards bonus for fast runs', () => {
    const ctx = { checkpoints: [{ index: 0, time: 30 }, { index: 1, time: 40 }], distance: 100, fidelity: 1 }
    expect(pluginScore(samplePlugin, ctx)).toBe(250)
  })
  it('awards nothing for slow runs', () => {
    const ctx = { checkpoints: [{ index: 0, time: 100 }], distance: 100, fidelity: 1 }
    expect(pluginScore(samplePlugin, ctx)).toBe(0)
  })
  it('throws on non-finite score', () => {
    const bad = loadPlugin({ name: 'b', version: '1', hooks: { score: () => NaN } })
    expect(() => pluginScore(bad, { checkpoints: [], distance: 0, fidelity: 1 })).toThrow(PluginError)
  })
})

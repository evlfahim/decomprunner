import type { DecompiledMap, PortSpec, TilesetMeta } from './types'

/** Context passed to a plugin's scoring hook. */
export interface PluginScoreContext {
  checkpoints: { index: number; time: number }[]
  distance: number
  fidelity: number
}

/** Hooks a plugin may implement. All are optional and pure. */
export interface PluginHooks {
  /** Adjust the port spec (e.g. custom movement rules). */
  adjustPort?(port: PortSpec): PortSpec
  /** Adjust the tileset metadata (e.g. custom fidelity). */
  adjustTileset?(tileset: TilesetMeta): TilesetMeta
  /** Custom scoring rule; return points or undefined to skip. */
  score?(ctx: PluginScoreContext): number
}

export interface PluginManifest {
  name: string
  version: string
  description?: string
  hooks: PluginHooks
}

export class PluginError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'PluginError'
  }
}

function assertHook(fn: unknown, field: string): void {
  if (fn !== undefined && typeof fn !== 'function') throw new PluginError(`plugin.hooks.${field} must be a function`)
}

/** Validate a plugin manifest (object or JSON string). */
export function loadPlugin(raw: unknown): PluginManifest {
  const parsed = typeof raw === 'string' ? safeParse(raw) : raw
  if (typeof parsed !== 'object' || parsed === null) throw new PluginError('plugin must be an object')
  const p = parsed as Record<string, unknown>
  if (typeof p.name !== 'string' || !p.name) throw new PluginError('plugin.name required')
  if (typeof p.version !== 'string' || !p.version) throw new PluginError('plugin.version required')
  if (p.description !== undefined && typeof p.description !== 'string') throw new PluginError('plugin.description must be a string')
  const hooksRaw = p.hooks
  if (hooksRaw !== undefined && (typeof hooksRaw !== 'object' || hooksRaw === null)) throw new PluginError('plugin.hooks must be an object')
  const hooks = (hooksRaw ?? {}) as Record<string, unknown>
  assertHook(hooks.adjustPort, 'adjustPort')
  assertHook(hooks.adjustTileset, 'adjustTileset')
  assertHook(hooks.score, 'score')
  return {
    name: p.name,
    version: p.version,
    description: p.description as string | undefined,
    hooks: {
      adjustPort: hooks.adjustPort as PluginHooks['adjustPort'],
      adjustTileset: hooks.adjustTileset as PluginHooks['adjustTileset'],
      score: hooks.score as PluginHooks['score'],
    },
  }
}

function safeParse(json: string): unknown {
  try {
    return JSON.parse(json)
  } catch {
    throw new PluginError('plugin must be valid JSON')
  }
}

/** Apply a plugin's adjust hooks to a decompiled map (returns a new object). */
export function applyPlugin(plugin: PluginManifest, data: DecompiledMap): DecompiledMap {
  const p = loadPlugin(plugin)
  return {
    map: data.map,
    tileset: p.hooks.adjustTileset ? p.hooks.adjustTileset(data.tileset) : data.tileset,
    port: p.hooks.adjustPort ? p.hooks.adjustPort(data.port) : data.port,
  }
}

/** Run a plugin's score hook; returns 0 when the plugin has none. */
export function pluginScore(plugin: PluginManifest, ctx: PluginScoreContext): number {
  const p = loadPlugin(plugin)
  if (!p.hooks.score) return 0
  const v = p.hooks.score(ctx)
  if (!Number.isFinite(v)) throw new PluginError('plugin score hook must return a finite number')
  return v
}

/** A sample plugin: boosts run speed and awards bonus points for fast runs. */
export const samplePlugin: PluginManifest = {
  name: 'sample-speed-bonus',
  version: '1.0.0',
  description: 'Boosts run speed by 10% and awards bonus points for fast runs.',
  hooks: {
    adjustPort: (port) => ({ ...port, runSpeed: port.runSpeed * 1.1 }),
    score: (ctx) => {
      const avg = ctx.checkpoints.length ? ctx.checkpoints.reduce((s, c) => s + c.time, 0) / ctx.checkpoints.length : Infinity
      return avg < 50 ? 250 : 0
    },
  },
}

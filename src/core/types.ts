/** Core data types for DecompRunner. Pure TypeScript, no DOM. */

export interface TilesetMeta {
  name: string
  tileSize: number
  /** Per-tile fidelity scores 0..1, keyed by tile id. */
  tileFidelity?: Record<string, number>
  /** Collision mask per tile id (0 = solid, 1 = empty) or boolean. */
  collision?: Record<string, boolean>
  /** Animation frame count per tile id. */
  animFrames?: Record<string, number>
}

export interface MapData {
  name: string
  width: number
  height: number
  /** Row-major tile ids, length width*height. -1 = empty. */
  tiles: number[]
  spawn: { x: number; y: number }
  checkpoints?: { x: number; y: number }[]
}

export interface PortSpec {
  name: string
  gravity: number
  jumpVelocity: number
  runSpeed: number
  coyoteTime: number
  jumpCut: number
  friction: number
  /** Input timing window in ms for jump buffering. */
  jumpBuffer: number
}

export interface DecompiledMap {
  map: MapData
  tileset: TilesetMeta
  port: PortSpec
}

export interface LoadedMap {
  map: MapData
  tileset: TilesetMeta
  port: PortSpec
  /** 0..1 overall fidelity of the map as loaded. */
  fidelity: number
}

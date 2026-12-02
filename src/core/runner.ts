import type { DecompiledMap, MapData, TilesetMeta, PortSpec } from './types'
import { Player, NO_INPUT, type PhysicsInput } from './physics'
import { mapFidelity } from './fidelity'

export interface RunnerEvent {
  type: 'checkpoint' | 'death' | 'finish'
  x: number
  y: number
  time: number
}

export interface RunnerState {
  x: number
  y: number
  vx: number
  vy: number
  onGround: boolean
  time: number
  distance: number
  checkpointsReached: number
  finished: boolean
  dead: boolean
}

/**
 * Deterministic runner: fixed-timestep loop around the Player physics.
 * No wall-clock, no randomness — same inputs always produce the same state.
 */
export class Runner {
  readonly player: Player
  readonly map: MapData
  readonly tileset: TilesetMeta
  readonly port: PortSpec
  readonly fidelity: number
  time = 0
  distance = 0
  checkpointsReached = 0
  finished = false
  dead = false
  private lastCheckpointIndex = -1
  private events: RunnerEvent[] = []

  constructor(data: DecompiledMap, fidelity?: number) {
    this.map = data.map
    this.tileset = data.tileset
    this.port = data.port
    this.fidelity = fidelity ?? mapFidelity(data.map, data.tileset).overall
    this.player = new Player(data.map.spawn.x, data.map.spawn.y, data.tileset.tileSize)
  }

  get state(this: Runner): RunnerState {
    return {
      x: this.player.x, y: this.player.y, vx: this.player.vx, vy: this.player.vy,
      onGround: this.player.onGround, time: this.time, distance: this.distance,
      checkpointsReached: this.checkpointsReached, finished: this.finished, dead: this.dead,
    }
  }

  /** Drain events emitted since the last call. */
  drainEvents(): RunnerEvent[] {
    const e = this.events
    this.events = []
    return e
  }

  step(dt: number, input: PhysicsInput = NO_INPUT): RunnerState {
    if (this.finished || this.dead) return this.state
    this.time += dt
    this.player.step(dt, input, this.map, this.tileset, this.port, this.fidelity)
    this.distance = Math.max(this.distance, this.player.x)

    // Checkpoint detection (in order)
    const cps = this.map.checkpoints ?? []
    const next = cps[this.lastCheckpointIndex + 1]
    if (next) {
      const cpX = (next.x + 0.5) * this.tileset.tileSize
      if (this.player.x + this.player.size >= cpX) {
        this.lastCheckpointIndex++
        this.checkpointsReached++
        this.events.push({ type: 'checkpoint', x: next.x, y: next.y, time: this.time })
      }
    }

    // Death: fell below the map
    if (this.player.y > this.map.height * this.tileset.tileSize + this.tileset.tileSize) {
      this.dead = true
      this.events.push({ type: 'death', x: this.player.x, y: this.player.y, time: this.time })
    }

    // Finish: reached the right edge
    if (this.player.x + this.player.size >= this.map.width * this.tileset.tileSize) {
      this.finished = true
      this.events.push({ type: 'finish', x: this.player.x, y: this.player.y, time: this.time })
    }

    return this.state
  }

  /** Reset to spawn, keeping the same map/tileset/port/fidelity. */
  reset(): void {
    this.player = new Player(this.map.spawn.x, this.map.spawn.y, this.tileset.tileSize)
    this.time = 0
    this.distance = 0
    this.checkpointsReached = 0
    this.finished = false
    this.dead = false
    this.lastCheckpointIndex = -1
    this.events = []
  }

  /** Respawn at the last reached checkpoint (or spawn), keeping time/distance. */
  respawn(): void {
    const cps = this.map.checkpoints ?? []
    const cp = this.lastCheckpointIndex >= 0 ? cps[this.lastCheckpointIndex] : this.map.spawn
    this.player = new Player(cp.x, cp.y, this.tileset.tileSize)
    this.dead = false
    this.finished = false
  }
}

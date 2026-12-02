import type { MapData, PortSpec, TilesetMeta } from './types'
import { isSolid } from './map'

export interface PhysicsInput {
  left: boolean
  right: boolean
  jump: boolean
  jumpPressed: boolean
  jumpReleased: boolean
}

export const NO_INPUT: PhysicsInput = { left: false, right: false, jump: false, jumpPressed: false, jumpReleased: false }

export interface PhysicsState {
  x: number
  y: number
  vx: number
  vy: number
  onGround: boolean
  coyote: number
  buffer: number
}

/** Effective physics constants after fidelity scaling. */
export interface EffectivePort {
  gravity: number
  jumpVelocity: number
  runSpeed: number
  coyoteTime: number
  jumpCut: number
  friction: number
  jumpBuffer: number
}

/**
 * Scale port constants by fidelity (0..1). Lower fidelity means:
 * less coyote time, weaker jump cut, weaker friction (slippery).
 */
export function effectivePort(port: PortSpec, fidelity: number): EffectivePort {
  const f = Math.max(0, Math.min(1, fidelity))
  return {
    gravity: port.gravity,
    jumpVelocity: port.jumpVelocity,
    runSpeed: port.runSpeed,
    coyoteTime: port.coyoteTime * (0.25 + 0.75 * f),
    jumpCut: 1 - (1 - port.jumpCut) * f,
    friction: port.friction * (0.25 + 0.75 * f),
    jumpBuffer: port.jumpBuffer,
  }
}

export class Player {
  x: number
  y: number
  vx = 0
  vy = 0
  onGround = false
  coyote = 0
  buffer = 0
  readonly size: number

  constructor(spawnX: number, spawnY: number, tileSize: number) {
    this.x = spawnX * tileSize
    this.y = spawnY * tileSize
    this.size = tileSize
  }

  get state(this: Player): PhysicsState {
    return { x: this.x, y: this.y, vx: this.vx, vy: this.vy, onGround: this.onGround, coyote: this.coyote, buffer: this.buffer }
  }

  step(dt: number, input: PhysicsInput, map: MapData, tileset: TilesetMeta, port: PortSpec, fidelity = 1): void {
    const eff = effectivePort(port, fidelity)
    const size = this.size

    // Jump buffering
    if (input.jumpPressed) this.buffer = eff.jumpBuffer
    else this.buffer = Math.max(0, this.buffer - dt)

    // Horizontal movement
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0)
    if (dir !== 0) {
      const target = dir * eff.runSpeed
      const accel = eff.runSpeed * 10 // px/s^2-ish approach
      const d = target - this.vx
      const step = Math.sign(d) * Math.min(Math.abs(d), accel * dt)
      this.vx += step
    } else {
      // friction
      const f = eff.friction * dt
      if (Math.abs(this.vx) <= f) this.vx = 0
      else this.vx -= Math.sign(this.vx) * f
    }

    // Jump
    if (this.buffer > 0 && (this.onGround || this.coyote > 0)) {
      this.vy = -eff.jumpVelocity
      this.buffer = 0
      this.coyote = 0
      this.onGround = false
    }

    // Jump cut
    if (input.jumpReleased && this.vy < 0) {
      this.vy *= eff.jumpCut
    }

    // Gravity
    this.vy += eff.gravity * dt

    // Coyote timer
    if (this.onGround) this.coyote = eff.coyoteTime
    else this.coyote = Math.max(0, this.coyote - dt)

    // Integrate X
    this.x += this.vx * dt
    this.resolveAxis(map, tileset, 'x')

    // Integrate Y
    this.y += this.vy * dt
    this.resolveAxis(map, tileset, 'y')

    // Ground state after resolution
    this.onGround = this.checkGround(map, tileset)
    if (this.onGround) this.coyote = eff.coyoteTime
  }

  private solidAt(map: MapData, tileset: TilesetMeta, px: number, py: number): boolean {
    const tx = Math.floor(px / this.size)
    const ty = Math.floor(py / this.size)
    return isSolid(map, tileset, tx, ty)
  }

  private resolveAxis(map: MapData, tileset: TilesetMeta, axis: 'x' | 'y'): void {
    const size = this.size
    const left = Math.floor(this.x / size)
    const right = Math.floor((this.x + size - 0.001) / size)
    const top = Math.floor(this.y / size)
    const bottom = Math.floor((this.y + size - 0.001) / size)

    if (axis === 'x') {
      if (this.vx > 0) {
        for (let ty = top; ty <= bottom; ty++) {
          if (isSolid(map, tileset, right, ty)) {
            this.x = (right) * size - size - 0.001
            this.vx = 0
            break
          }
        }
      } else if (this.vx < 0) {
        for (let ty = top; ty <= bottom; ty++) {
          if (isSolid(map, tileset, left, ty)) {
            this.x = (left + 1) * size + 0.001
            this.vx = 0
            break
          }
        }
      }
    } else {
      if (this.vy > 0) {
        for (let tx = left; tx <= right; tx++) {
          if (isSolid(map, tileset, tx, bottom)) {
            this.y = bottom * size - size - 0.001
            this.vy = 0
            break
          }
        }
      } else if (this.vy < 0) {
        for (let tx = left; tx <= right; tx++) {
          if (isSolid(map, tileset, tx, top)) {
            this.y = (top + 1) * size + 0.001
            this.vy = 0
            break
          }
        }
      }
    }
  }

  private checkGround(map: MapData, tileset: TilesetMeta): boolean {
    const size = this.size
    const px = this.x + size * 0.5
    const py = this.y + size + 1
    const tx = Math.floor(px / size)
    const ty = Math.floor(py / size)
    return isSolid(map, tileset, tx, ty)
  }
}

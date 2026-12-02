import type { DecompiledMap } from './types'
import { Runner, type RunnerState } from './runner'
import type { PhysicsInput } from './physics'
import { NO_INPUT } from './physics'

export interface ReplayFrame {
  dt: number
  input: PhysicsInput
}

export interface Replay {
  version: 1
  frames: ReplayFrame[]
}

/** Records fixed-timestep inputs for a deterministic replay. */
export class ReplayRecorder {
  private frames: ReplayFrame[] = []

  record(dt: number, input: PhysicsInput = NO_INPUT): void {
    if (!(dt > 0)) throw new Error('dt must be positive')
    this.frames.push({ dt, input: { ...input } })
  }

  get length(): number {
    return this.frames.length
  }

  toJSON(): Replay {
    return { version: 1, frames: this.frames.map(f => ({ dt: f.dt, input: { ...f.input } })) }
  }

  toString(): string {
    return JSON.stringify(this.toJSON())
  }

  static fromJSON(json: string | Replay): Replay {
    const parsed = typeof json === 'string' ? JSON.parse(json) : json
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.frames)) {
      throw new Error('Invalid replay: expected { version: 1, frames: [] }')
    }
    for (const f of parsed.frames) {
      if (!(f.dt > 0) || !f.input) throw new Error('Invalid replay frame')
      f.input = {
        left: !!f.input.left, right: !!f.input.right, jump: !!f.input.jump,
        jumpPressed: !!f.input.jumpPressed, jumpReleased: !!f.input.jumpReleased,
      }
    }
    return { version: 1, frames: parsed.frames }
  }
}

/** Replay a recorded run against a fresh Runner; returns the final state. */
export function replay(data: DecompiledMap, frames: Replay | string, fidelity?: number): { runner: Runner; state: RunnerState } {
  const rec = ReplayRecorder.fromJSON(frames as Replay | string)
  const runner = new Runner(data, fidelity)
  for (const f of rec.frames) runner.step(f.dt, f.input)
  return { runner, state: runner.state }
}

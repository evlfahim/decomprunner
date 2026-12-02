import { describe, it, expect } from 'vitest'
import { ReplayRecorder, replay } from './replay'
import { Runner } from './runner'
import type { DecompiledMap } from './types'

const fixture: DecompiledMap = {
  map: {
    name: 'replay-test', width: 40, height: 12,
    tiles: Array(40 * 12).fill(-1),
    spawn: { x: 2, y: 8 },
    checkpoints: [{ x: 15, y: 9 }, { x: 30, y: 9 }],
  },
  tileset: { name: 't', tileSize: 32 },
  port: { name: 'p', gravity: 2000, jumpVelocity: 700, runSpeed: 200, coyoteTime: 0.1, jumpCut: 0.4, friction: 1500, jumpBuffer: 0.12 },
}
// ground row
fixture.map.tiles = fixture.map.tiles.map((t, i) => {
  const x = i % 40, y = Math.floor(i / 40)
  return y >= 10 ? 1 : t
})

function scriptedInputs(n: number) {
  const inputs = []
  for (let i = 0; i < n; i++) {
    inputs.push({ left: false, right: true, jump: i % 40 < 6, jumpPressed: i % 40 === 0, jumpReleased: i % 40 === 5 })
  }
  return inputs
}

describe('replay', () => {
  it('round-trips through JSON and reproduces the exact state', () => {
    const inputs = scriptedInputs(120)
    const rec = new ReplayRecorder()
    const live = new Runner(fixture)
    for (const inp of inputs) {
      rec.record(1 / 60, inp)
      live.step(1 / 60, inp)
    }
    const json = rec.toString()
    const parsed = ReplayRecorder.fromJSON(json)
    expect(parsed.frames).toHaveLength(120)
    const { state } = replay(fixture, json)
    expect(state.x).toBeCloseTo(live.state.x, 10)
    expect(state.y).toBeCloseTo(live.state.y, 10)
    expect(state.time).toBeCloseTo(live.state.time, 10)
    expect(state.checkpointsReached).toBe(live.state.checkpointsReached)
    expect(state.finished).toBe(live.state.finished)
  })

  it('rejects invalid replays', () => {
    expect(() => ReplayRecorder.fromJSON('{"version":2,"frames":[]}')).toThrow()
    expect(() => ReplayRecorder.fromJSON('{"version":1,"frames":[{"dt":0,"input":{}}]}')).toThrow()
    expect(() => new ReplayRecorder().record(0)).toThrow()
  })

  it('replays deterministically', () => {
    const rec = new ReplayRecorder()
    for (const inp of scriptedInputs(60)) rec.record(1 / 60, inp)
    const a = replay(fixture, rec.toString()).state
    const b = replay(fixture, rec.toString()).state
    expect(a).toEqual(b)
  })
})

import { describe, it, expect } from 'vitest'
import { accuracyMeter, checkpointScore, totalScore, runScore } from './scoring'
import type { PortSpec } from './types'

const port: PortSpec = {
  name: 'test', gravity: 2000, jumpVelocity: 700, runSpeed: 300,
  coyoteTime: 0.1, jumpCut: 0.5, friction: 800, jumpBuffer: 0.12,
}

describe('accuracyMeter', () => {
  it('is perfect at fidelity 1', () => {
    const m = accuracyMeter(port, 1)
    expect(m.gravity).toBe(1)
    expect(m.jump).toBe(1)
    expect(m.run).toBe(1)
    expect(m.input).toBe(1)
    expect(m.overall).toBe(1)
  })
  it('degrades all metrics at low fidelity', () => {
    const m = accuracyMeter(port, 0)
    expect(m.gravity).toBeLessThan(1)
    expect(m.jump).toBeLessThan(1)
    expect(m.run).toBeLessThan(1)
    expect(m.input).toBeLessThan(1)
    expect(m.overall).toBeLessThan(1)
  })
  it('clamps fidelity outside 0..1', () => {
    const a = accuracyMeter(port, -1)
    const b = accuracyMeter(port, 0)
    expect(a.overall).toBe(b.overall)
    const c = accuracyMeter(port, 2)
    expect(c.overall).toBe(1)
  })
})

describe('checkpointScore', () => {
  it('returns 0 for invalid index/time', () => {
    expect(checkpointScore(-1, 10, 1)).toBe(0)
    expect(checkpointScore(0, -1, 1)).toBe(0)
    expect(checkpointScore(NaN, 10, 1)).toBe(0)
  })
  it('scales with fidelity', () => {
    expect(checkpointScore(0, 10, 0.5)).toBeLessThan(checkpointScore(0, 10, 1))
  })
  it('grows with checkpoint index', () => {
    expect(checkpointScore(2, 10, 1)).toBeGreaterThan(checkpointScore(0, 10, 1))
  })
  it('gives speed bonus for fast clears', () => {
    expect(checkpointScore(0, 0, 1)).toBeGreaterThan(checkpointScore(0, 100, 1))
  })
})

describe('totalScore / runScore', () => {
  it('sums checkpoint scores', () => {
    const cps = [{ index: 0, time: 10 }, { index: 1, time: 10 }]
    expect(totalScore(cps, 1)).toBe(checkpointScore(0, 10, 1) + checkpointScore(1, 10, 1))
  })
  it('handles empty checkpoints', () => {
    expect(totalScore([], 1)).toBe(0)
  })
  it('runScore adds distance bonus', () => {
    const s = runScore([], 100, 1)
    expect(s).toBe(50)
  })
  it('runScore ignores invalid distance', () => {
    expect(runScore([], NaN, 1)).toBe(0)
    expect(runScore([], -5, 1)).toBe(0)
  })
})

import { describe, it, expect } from 'vitest'
import { createGame, DEMO_MAP } from './app'

function stubCanvas() {
  return { width: 800, height: 400, getContext: () => null }
}

describe('ui smoke', () => {
  it('creates a game and steps deterministically', () => {
    const game = createGame(stubCanvas(), DEMO_MAP)
    const v1 = game.step(1 / 60, { left: false, right: true, jump: false, jumpPressed: false, jumpReleased: false })
    expect(v1.distance).toBeGreaterThanOrEqual(0)
    expect(v1.fidelity).toBeGreaterThan(0)
    expect(v1.accuracy).toBeGreaterThan(0)
    const v2 = game.step(1 / 60, { left: false, right: true, jump: false, jumpPressed: false, jumpReleased: false })
    expect(v2.time).toBeCloseTo(v1.time + 1 / 60, 5)
  })

  it('draws without a 2d context (no-op)', () => {
    const game = createGame(stubCanvas(), DEMO_MAP)
    expect(() => game.draw()).not.toThrow()
  })

  it('resets and respawns', () => {
    const game = createGame(stubCanvas(), DEMO_MAP)
    game.step(1 / 60)
    game.reset()
    expect(game.view().time).toBe(0)
    game.respawn()
    expect(game.view().dead).toBe(false)
  })
})

describe('createGame raw input', () => {
  it('accepts a JSON string', () => {
    const game = createGame(stubCanvas(), JSON.stringify(DEMO_MAP))
    expect(game.view().fidelity).toBeGreaterThan(0)
  })

  it('rejects non-objects with a clean error', () => {
    expect(() => createGame(stubCanvas(), 'not json')).toThrow()
    expect(() => createGame(stubCanvas(), 42)).toThrow()
    expect(() => createGame(stubCanvas(), null)).toThrow()
  })
})

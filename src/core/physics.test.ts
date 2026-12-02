import { describe, it, expect } from 'vitest'
import { Player, effectivePort, NO_INPUT } from './physics'
import { parseDecompiledMap } from './map'

const fixture = {
  map: {
    name: 'physics-map', width: 10, height: 6,
    tiles: [
      -1, -1, -1, -1, -1, -1, -1, -1, -1, -1,
      -1, -1, -1, -1, -1, -1, -1, -1, -1, -1,
      -1, -1, -1, -1, -1, -1, -1, -1, -1, -1,
      -1, -1, -1, -1, -1, -1, -1, -1, -1, -1,
      -1, -1, -1, -1, -1, -1, -1, -1, -1, -1,
      1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
    ],
    spawn: { x: 1, y: 4 },
  },
  tileset: {
    name: 'ts', tileSize: 16,
    collision: { '1': true },
  },
  port: {
    name: 'port', gravity: 2000, jumpVelocity: 600, runSpeed: 150,
    coyoteTime: 0.1, jumpCut: 0.5, friction: 800, jumpBuffer: 0.12,
  },
}

const dt = 1 / 60

function setup() {
  const d = parseDecompiledMap(fixture)
  const p = new Player(d.map.spawn.x, d.map.spawn.y, d.tileset.tileSize)
  return { d, p }
}

describe('effectivePort', () => {
  it('scales coyote/friction/jumpCut by fidelity', () => {
    const d = parseDecompiledMap(fixture)
    const eff = effectivePort(d.port, 0.5)
    expect(eff.coyoteTime).toBeCloseTo(0.1 * 0.625)
    expect(eff.friction).toBeCloseTo(800 * 0.625)
    expect(eff.jumpCut).toBeCloseTo(1 - 0.5 * 0.5)
    expect(eff.gravity).toBeCloseTo(2000 * 0.75)
    expect(eff.jumpVelocity).toBeCloseTo(600 * 0.75)
    expect(eff.runSpeed).toBeCloseTo(150 * 0.75)
  })

  it('clamps fidelity to 0..1', () => {
    const d = parseDecompiledMap(fixture)
    expect(effectivePort(d.port, 2).coyoteTime).toBeCloseTo(0.1)
    expect(effectivePort(d.port, -1).coyoteTime).toBeCloseTo(0.1 * 0.25)
  })
})

describe('Player physics', () => {
  it('falls and lands on the ground', () => {
    const { d, p } = setup()
    for (let i = 0; i < 120; i++) p.step(dt, NO_INPUT, d.map, d.tileset, d.port)
    expect(p.onGround).toBe(true)
    expect(p.vy).toBe(0)
  })

  it('runs right at run speed', () => {
    const { d, p } = setup()
    for (let i = 0; i < 60; i++) p.step(dt, { ...NO_INPUT, right: true }, d.map, d.tileset, d.port)
    expect(p.vx).toBeCloseTo(150, 0)
    expect(p.x).toBeGreaterThan(16)
  })

  it('jumps when jump pressed on ground', () => {
    const { d, p } = setup()
    for (let i = 0; i < 60; i++) p.step(dt, NO_INPUT, d.map, d.tileset, d.port)
    p.step(dt, { ...NO_INPUT, jump: true, jumpPressed: true }, d.map, d.tileset, d.port)
    expect(p.vy).toBeLessThan(0)
  })

  it('jump buffers a press slightly before landing', () => {
    const { d, p } = setup()
    // airborne: spawn above ground, press jump before landing
    p.step(dt, { ...NO_INPUT, jump: true, jumpPressed: true }, d.map, d.tileset, d.port)
    expect(p.buffer).toBeGreaterThan(0)
  })

  it('jump cut reduces upward velocity on release', () => {
    const { d, p } = setup()
    for (let i = 0; i < 60; i++) p.step(dt, NO_INPUT, d.map, d.tileset, d.port)
    p.step(dt, { ...NO_INPUT, jump: true, jumpPressed: true }, d.map, d.tileset, d.port)
    const vyBefore = p.vy
    p.step(dt, { ...NO_INPUT, jumpReleased: true }, d.map, d.tileset, d.port)
    // after release, vy should be less negative than it would be without cut
    expect(p.vy).toBeGreaterThan(vyBefore * 0.5 - 1)
  })

  it('friction stops horizontal motion', () => {
    const { d, p } = setup()
    for (let i = 0; i < 30; i++) p.step(dt, { ...NO_INPUT, right: true }, d.map, d.tileset, d.port)
    for (let i = 0; i < 120; i++) p.step(dt, NO_INPUT, d.map, d.tileset, d.port)
    expect(p.vx).toBe(0)
  })

  it('coyote time allows jump shortly after leaving ground', () => {
    const { d, p } = setup()
    // walk off the right edge of the map
    for (let i = 0; i < 600 && p.x < 10 * 16; i++) p.step(dt, { ...NO_INPUT, right: true }, d.map, d.tileset, d.port)
    // now airborne past the edge
    p.step(dt, NO_INPUT, d.map, d.tileset, d.port)
    expect(p.onGround).toBe(false)
    p.step(dt, { ...NO_INPUT, jump: true, jumpPressed: true }, d.map, d.tileset, d.port)
    expect(p.vy).toBeLessThan(0)
  })

  it('lower fidelity reduces coyote time', () => {
    const { d, p } = setup()
    for (let i = 0; i < 600 && p.x < 10 * 16; i++) p.step(dt, { ...NO_INPUT, right: true }, d.map, d.tileset, d.port)
    p.step(dt, NO_INPUT, d.map, d.tileset, d.port, 0.1)
    expect(p.coyote).toBeLessThan(0.1)
  })
})

import { describe, it, expect } from 'vitest'
import { createInputState, applyKey, applyZone, zoneFor, consumeInput, bindKeyboard, bindTouch, createInputAdapter } from './input'

describe('input adapter', () => {
  it('maps arrows/WASD to left/right/jump', () => {
    const s = createInputState()
    applyKey(s, 'ArrowRight', true)
    expect(s.right).toBe(true)
    applyKey(s, 'KeyA', true)
    expect(s.left).toBe(true)
    applyKey(s, 'Space', true)
    expect(s.jump).toBe(true)
    expect(s.jumpPressed).toBe(true)
    applyKey(s, 'Space', false)
    expect(s.jump).toBe(false)
    expect(s.jumpReleased).toBe(true)
  })

  it('ignores repeats for jumpPressed', () => {
    const s = createInputState()
    applyKey(s, 'Space', true)
    applyKey(s, 'Space', true, true)
    expect(s.jumpPressed).toBe(true)
    consumeInput(s)
    applyKey(s, 'Space', true, true)
    expect(s.jumpPressed).toBe(false)
  })

  it('sets reset/respawn flags', () => {
    const s = createInputState()
    applyKey(s, 'KeyR', true)
    applyKey(s, 'KeyX', true)
    expect(s.reset).toBe(true)
    expect(s.respawn).toBe(true)
    consumeInput(s)
    expect(s.reset).toBe(false)
    expect(s.respawn).toBe(false)
  })

  it('zoneFor splits surface into thirds', () => {
    expect(zoneFor(0.1)).toBe('left')
    expect(zoneFor(0.5)).toBe('jump')
    expect(zoneFor(0.9)).toBe('right')
  })

  it('applyZone toggles jump with pressed/released', () => {
    const s = createInputState()
    applyZone(s, 'jump', true)
    expect(s.jumpPressed).toBe(true)
    applyZone(s, 'jump', false)
    expect(s.jumpReleased).toBe(true)
  })

  it('bindKeyboard wires events and unbinds', () => {
    const listeners = new Map<string, Function[]>()
    const target = {
      addEventListener: (t: string, fn: Function) => { listeners.set(t, [...(listeners.get(t) ?? []), fn]) },
      removeEventListener: (t: string, fn: Function) => { listeners.set(t, (listeners.get(t) ?? []).filter((f) => f !== fn)) },
    }
    const s = createInputState()
    const unbind = bindKeyboard(target as any, s)
    for (const fn of listeners.get('keydown') ?? []) fn({ code: 'ArrowRight', repeat: false, preventDefault: () => {} })
    expect(s.right).toBe(true)
    unbind()
    expect((listeners.get('keydown') ?? []).length).toBe(0)
  })

  it('bindTouch tracks pointers and multi-touch zones', () => {
    const listeners = new Map<string, Function[]>()
    const target = {
      getBoundingClientRect: () => ({ left: 0, width: 300 }),
      addEventListener: (t: string, fn: Function) => { listeners.set(t, [...(listeners.get(t) ?? []), fn]) },
      removeEventListener: (t: string, fn: Function) => { listeners.set(t, (listeners.get(t) ?? []).filter((f) => f !== fn)) },
    }
    const s = createInputState()
    bindTouch(target as any, s)
    const down = (e: any) => (listeners.get('pointerdown') ?? []).forEach((f) => f(e))
    const up = (e: any) => (listeners.get('pointerup') ?? []).forEach((f) => f(e))
    down({ pointerId: 1, clientX: 30, preventDefault: () => {} })
    down({ pointerId: 2, clientX: 270, preventDefault: () => {} })
    expect(s.left).toBe(true)
    expect(s.right).toBe(true)
    up({ pointerId: 1 })
    expect(s.left).toBe(false)
    expect(s.right).toBe(true)
  })

  it('createInputAdapter disposes listeners', () => {
    const target = {
      addEventListener: () => {}, removeEventListener: () => {},
      getBoundingClientRect: () => ({ left: 0, width: 100 }),
    }
    const adapter = createInputAdapter({ keyboardTarget: target as any, touchTarget: target as any })
    expect(adapter.state.jump).toBe(false)
    expect(() => adapter.dispose()).not.toThrow()
  })
})

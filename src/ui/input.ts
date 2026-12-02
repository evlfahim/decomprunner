/**
 * Keyboard/touch input adapter for DecompRunner.
 * Produces a PhysicsInput-compatible state; DOM-light so it can be tested in Node.
 */
import type { PhysicsInput } from '../core/physics'

export interface InputState extends PhysicsInput {
  reset: boolean
  respawn: boolean
}

export function createInputState(): InputState {
  return { left: false, right: false, jump: false, jumpPressed: false, jumpReleased: false, reset: false, respawn: false }
}

const LEFT_CODES = new Set(['ArrowLeft', 'KeyA'])
const RIGHT_CODES = new Set(['ArrowRight', 'KeyD'])
const JUMP_CODES = new Set(['Space', 'ArrowUp', 'KeyW'])

/** Pure key handling: returns true if the event was consumed. */
export function applyKey(state: InputState, code: string, down: boolean, repeat = false): boolean {
  if (LEFT_CODES.has(code)) { state.left = down; return true }
  if (RIGHT_CODES.has(code)) { state.right = down; return true }
  if (JUMP_CODES.has(code)) {
    if (down && !repeat && !state.jump) { state.jump = true; state.jumpPressed = true }
    else if (!down && state.jump) { state.jump = false; state.jumpReleased = true }
    return true
  }
  if (down && !repeat && code === 'KeyR') { state.reset = true; return true }
  if (down && !repeat && code === 'KeyX') { state.respawn = true; return true }
  return false
}

/** Pure touch-zone handling. zone: 'left' | 'right' | 'jump' */
export function applyZone(state: InputState, zone: 'left' | 'right' | 'jump', down: boolean): void {
  if (zone === 'left') state.left = down
  else if (zone === 'right') state.right = down
  else {
    if (down && !state.jump) { state.jump = true; state.jumpPressed = true }
    else if (!down && state.jump) { state.jump = false; state.jumpReleased = true }
  }
}

/** Zone from a horizontal position (0..1) within a touch surface. */
export function zoneFor(x: number): 'left' | 'right' | 'jump' {
  if (x < 0.4) return 'left'
  if (x < 0.6) return 'jump'
  return 'right'
}

interface ListenerTarget {
  addEventListener(type: string, fn: (e: any) => void): void
  removeEventListener(type: string, fn: (e: any) => void): void
  getBoundingClientRect?: () => { left: number; width: number }
}

/** Bind keyboard events to an input state. Returns an unbind function. */
export function bindKeyboard(target: ListenerTarget, state: InputState): () => void {
  const onDown = (e: any) => { if (applyKey(state, e.code ?? e.key, true, e.repeat)) e.preventDefault?.() }
  const onUp = (e: any) => { if (applyKey(state, e.code ?? e.key, false)) e.preventDefault?.() }
  target.addEventListener('keydown', onDown)
  target.addEventListener('keyup', onUp)
  return () => {
    target.removeEventListener('keydown', onDown)
    target.removeEventListener('keyup', onUp)
  }
}

/**
 * Bind pointer/touch events to an input state.
 * Tracks active pointers so multi-touch works; zones are left/jump/right thirds.
 * Returns an unbind function.
 */
export function bindTouch(target: ListenerTarget, state: InputState): () => void {
  const pointers = new Map<number, 'left' | 'right' | 'jump'>()

  const zoneFromEvent = (e: any): 'left' | 'right' | 'jump' => {
    const rect = target.getBoundingClientRect?.()
    const w = rect?.width || 1
    const x = ((e.clientX ?? 0) - (rect?.left ?? 0)) / w
    return zoneFor(Math.max(0, Math.min(1, x)))
  }

  const recompute = () => {
    const zones = new Set(pointers.values())
    state.left = zones.has('left')
    state.right = zones.has('right')
    const jump = zones.has('jump')
    if (jump && !state.jump) { state.jump = true; state.jumpPressed = true }
    else if (!jump && state.jump) { state.jump = false; state.jumpReleased = true }
    else state.jump = jump
  }

  const onDown = (e: any) => {
    e.preventDefault?.()
    const zone = zoneFromEvent(e)
    pointers.set(e.pointerId ?? 0, zone)
    recompute()
  }
  const onMove = (e: any) => {
    if (!pointers.has(e.pointerId ?? 0)) return
    pointers.set(e.pointerId ?? 0, zoneFromEvent(e))
    recompute()
  }
  const onUp = (e: any) => {
    if (!pointers.delete(e.pointerId ?? 0)) return
    recompute()
  }

  target.addEventListener('pointerdown', onDown)
  target.addEventListener('pointermove', onMove)
  target.addEventListener('pointerup', onUp)
  target.addEventListener('pointercancel', onUp)
  return () => {
    target.removeEventListener('pointerdown', onDown)
    target.removeEventListener('pointermove', onMove)
    target.removeEventListener('pointerup', onUp)
    target.removeEventListener('pointercancel', onUp)
  }
}

/** Consume one-shot flags (reset/respawn/jumpPressed/jumpReleased) after a step. */
export function consumeInput(state: InputState): void {
  state.reset = false
  state.respawn = false
  state.jumpPressed = false
  state.jumpReleased = false
}

export interface InputAdapter {
  state: InputState
  dispose: () => void
}

/** Full adapter: keyboard on window + touch on a surface element. */
export function createInputAdapter(opts: {
  keyboardTarget?: ListenerTarget
  touchTarget?: ListenerTarget
}): InputAdapter {
  const state = createInputState()
  const unbinds: Array<() => void> = []
  if (opts.keyboardTarget) unbinds.push(bindKeyboard(opts.keyboardTarget, state))
  if (opts.touchTarget) unbinds.push(bindTouch(opts.touchTarget, state))
  return { state, dispose: () => unbinds.forEach((u) => u()) }
}

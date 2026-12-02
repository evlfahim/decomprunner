import type { PortSpec } from './types'
import { effectivePort } from './physics'

/** Per-metric accuracy 0..1: 1 = perfect fidelity, lower = deviation from ideal port. */
export interface AccuracyMeter {
  gravity: number
  jump: number
  run: number
  input: number
  overall: number
}

function metric(ideal: number, actual: number): number {
  if (ideal === 0) return actual === 0 ? 1 : 0
  const dev = Math.abs(actual - ideal) / Math.abs(ideal)
  return Math.max(0, Math.min(1, 1 - dev))
}

/**
 * Accuracy meter comparing the fidelity-scaled effective port against the ideal port.
 * gravity/jump/run are unscaled (always 1); input timing (coyote) degrades with fidelity.
 */
export function accuracyMeter(port: PortSpec, fidelity: number): AccuracyMeter {
  const f = Math.max(0, Math.min(1, fidelity))
  const eff = effectivePort(port, f)
  const gravity = metric(port.gravity, eff.gravity)
  const jump = metric(port.jumpVelocity, eff.jumpVelocity)
  const run = metric(port.runSpeed, eff.runSpeed)
  const input = metric(port.coyoteTime, eff.coyoteTime)
  const overall = (gravity + jump + run + input) / 4
  return { gravity, jump, run, input, overall }
}

/** Points for a single checkpoint. Fidelity-weighted, grows with checkpoint index. */
export function checkpointScore(index: number, time: number, fidelity: number): number {
  if (!Number.isFinite(index) || index < 0) return 0
  if (!Number.isFinite(time) || time < 0) return 0
  const f = Math.max(0, Math.min(1, fidelity))
  const base = 100 * (1 + index * 0.25)
  // Faster clears earn a small bonus, capped at +50%
  const speedBonus = time <= 0 ? 1.5 : Math.max(1, 1.5 - time / 100)
  return Math.round(base * f * speedBonus)
}

export interface CheckpointRecord {
  index: number
  time: number
}

/** Total accuracy-weighted score across checkpoints. */
export function totalScore(checkpoints: CheckpointRecord[], fidelity: number): number {
  let total = 0
  for (const cp of checkpoints) total += checkpointScore(cp.index, cp.time, fidelity)
  return total
}

/** Final run score: checkpoint points + distance bonus, fidelity-weighted. */
export function runScore(checkpoints: CheckpointRecord[], distance: number, fidelity: number): number {
  const f = Math.max(0, Math.min(1, fidelity))
  const d = Number.isFinite(distance) && distance > 0 ? distance : 0
  return totalScore(checkpoints, f) + Math.round(d * 0.5 * f)
}

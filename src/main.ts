import './style.css'
import { createGame } from './ui/app'

const canvas = document.getElementById('game') as HTMLCanvasElement
const game = createGame(canvas)

const input = { left: false, right: false, jump: false, jumpPressed: false, jumpReleased: false }
const keys = new Set<string>()

window.addEventListener('keydown', (e) => {
  if (e.repeat) return
  keys.add(e.code)
  if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = true
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = true
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') { input.jump = true; input.jumpPressed = true }
  if (e.code === 'KeyR') game.reset()
  if (e.code === 'KeyX') game.respawn()
})
window.addEventListener('keyup', (e) => {
  keys.delete(e.code)
  if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = false
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = false
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') { input.jump = false; input.jumpReleased = true }
})

const dt = 1 / 60
let last = performance.now()
let acc = 0
function frame(now: number) {
  acc += Math.min(0.1, (now - last) / 1000)
  last = now
  while (acc >= dt) {
    game.step(dt, input)
    input.jumpPressed = false
    input.jumpReleased = false
    acc -= dt
  }
  game.draw()
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)

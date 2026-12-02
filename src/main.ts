import './style.css'
import { createGame } from './ui/app'
import { createInputAdapter, consumeInput } from './ui/input'

const canvas = document.getElementById('game') as HTMLCanvasElement
const game = createGame(canvas)
const adapter = createInputAdapter({ keyboardTarget: window, touchTarget: canvas })

const dt = 1 / 60
let last = performance.now()
let acc = 0
function frame(now: number) {
  acc += Math.min(0.1, (now - last) / 1000)
  last = now
  while (acc >= dt) {
    const s = adapter.state
    game.step(dt, s)
    if (s.reset) game.reset()
    if (s.respawn) game.respawn()
    consumeInput(s)
    acc -= dt
  }
  game.draw()
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)

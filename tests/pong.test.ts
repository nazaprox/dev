import { describe, expect, it } from 'vitest'
import { BALL, H, PLAYER_ROW, W, createPong, stepPong, type PongState } from '../src/games/pong/pongLogic'

const base = (overrides: Partial<PongState>): PongState => ({
  ball: { x: W / 2, y: H / 2, vx: 0, vy: 0 },
  player: W / 2,
  ai: W / 2,
  playerScore: 0,
  aiScore: 0,
  ...overrides,
})

describe('pong', () => {
  it('la balle rebondit sur le mur gauche', () => {
    const s = base({ ball: { x: BALL / 2, y: 200, vx: -100, vy: 0 } })
    expect(stepPong(s, 0.01, W / 2).state.ball.vx).toBeGreaterThan(0)
  })

  it('une raquette touchée renvoie la balle vers le haut', () => {
    const s = base({ ball: { x: 150, y: PLAYER_ROW - BALL / 2 - 2, vx: 0, vy: 200 }, player: 150 })
    const { state } = stepPong(s, 0.01, 150)
    expect(state.ball.vy).toBeLessThan(0)
  })

  it('une balle ratée au fond donne un point à l’ordinateur', () => {
    const s = base({ ball: { x: 10, y: 445, vx: 0, vy: 200 }, player: 150 })
    const { state, goal } = stepPong(s, 0.05, 150)
    expect(goal).toBe('ai')
    expect(state.aiScore).toBe(1)
  })

  it('l’ordinateur suit la balle', () => {
    const s = base({ ai: 50, ball: { x: 200, y: 100, vx: 0, vy: 0 } })
    const { state } = stepPong(s, 0.1, W / 2)
    expect(state.ai).toBeGreaterThan(50)
    expect(state.ai).toBeLessThanOrEqual(200)
  })

  it('une partie commence à zéro', () => {
    const s = createPong(() => 0.5)
    expect(s.playerScore).toBe(0)
    expect(s.aiScore).toBe(0)
  })
})

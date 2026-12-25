export const W = 300
export const H = 450
export const PADDLE_W = 60
export const PADDLE_H = 10
export const BALL = 8
export const PLAYER_ROW = H - 40
export const AI_ROW = 30

const PLAYER_SPEED = 360
const AI_SPEED = 230
const START_SPEED = 260
const MAX_SPEED = 520

export interface Ball {
  x: number
  y: number
  vx: number
  vy: number
}

export interface PongState {
  ball: Ball
  player: number
  ai: number
  playerScore: number
  aiScore: number
}

export type Goal = 'player' | 'ai' | null

function serveBall(towards: 'player' | 'ai', random: () => number = Math.random): Ball {
  return {
    x: W / 2,
    y: H / 2,
    vx: (random() * 2 - 1) * 120,
    vy: towards === 'player' ? START_SPEED : -START_SPEED,
  }
}

export function createPong(random: () => number = Math.random): PongState {
  return { ball: serveBall('ai', random), player: W / 2, ai: W / 2, playerScore: 0, aiScore: 0 }
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

function speedUp(vx: number, vy: number): { vx: number; vy: number } {
  const speed = Math.hypot(vx, vy)
  const next = Math.min(MAX_SPEED, speed * 1.03)
  const ratio = next / speed
  return { vx: vx * ratio, vy: vy * ratio }
}

// Avance la partie de dt secondes. playerTarget : position horizontale visée par le joueur.
export function stepPong(state: PongState, dt: number, playerTarget: number): { state: PongState; goal: Goal } {
  const half = PADDLE_W / 2
  const towardsPlayer = (from: number, to: number, max: number) => {
    const diff = to - from
    return Math.abs(diff) <= max ? to : from + Math.sign(diff) * max
  }

  const player = clamp(towardsPlayer(state.player, playerTarget, PLAYER_SPEED * dt), half, W - half)
  const ai = clamp(towardsPlayer(state.ai, state.ball.x, AI_SPEED * dt), half, W - half)

  let { x, y, vx, vy } = state.ball
  x += vx * dt
  y += vy * dt

  if (x - BALL / 2 < 0) {
    x = BALL / 2
    vx = Math.abs(vx)
  }
  if (x + BALL / 2 > W) {
    x = W - BALL / 2
    vx = -Math.abs(vx)
  }

  // Raquette du joueur (en bas)
  if (vy > 0 && y + BALL / 2 >= PLAYER_ROW && y + BALL / 2 <= PLAYER_ROW + PADDLE_H + 12 && Math.abs(x - player) <= half + BALL / 2) {
    const boosted = speedUp(vx + ((x - player) / half) * 90, -Math.abs(vy))
    vx = boosted.vx
    vy = boosted.vy
    y = PLAYER_ROW - BALL / 2
  }

  // Raquette de l'ordinateur (en haut)
  if (vy < 0 && y - BALL / 2 <= AI_ROW + PADDLE_H && y - BALL / 2 >= AI_ROW - 12 && Math.abs(x - ai) <= half + BALL / 2) {
    const boosted = speedUp(vx + ((x - ai) / half) * 90, Math.abs(vy))
    vx = boosted.vx
    vy = boosted.vy
    y = AI_ROW + PADDLE_H + BALL / 2
  }

  const next: PongState = { ball: { x, y, vx, vy }, player, ai, playerScore: state.playerScore, aiScore: state.aiScore }

  if (y + BALL / 2 < 0) {
    return { state: { ...next, playerScore: next.playerScore + 1, ball: serveBall('ai') }, goal: 'player' }
  }
  if (y - BALL / 2 > H) {
    return { state: { ...next, aiScore: next.aiScore + 1, ball: serveBall('player') }, goal: 'ai' }
  }
  return { state: next, goal: null }
}

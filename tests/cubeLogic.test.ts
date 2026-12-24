import { describe, expect, it } from 'vitest'
import { randomScramble } from '../src/games/rubik3x3/cubeLogic'

function seededRandom(seed: number) {
  let state = seed
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
}

describe('randomScramble', () => {
  it('produce le nombre de coups demandé', () => {
    expect(randomScramble(20, seededRandom(1))).toHaveLength(20)
  })

  it('ne répète jamais la même face deux fois de suite', () => {
    const moves = randomScramble(200, seededRandom(42))
    for (let i = 1; i < moves.length; i++) {
      expect(moves[i][0]).not.toBe(moves[i - 1][0])
    }
  })

  it('utilise uniquement des notations valides', () => {
    const moves = randomScramble(100, seededRandom(7))
    for (const move of moves) {
      expect(move).toMatch(/^[UDLRFB](|'|2)$/)
    }
  })
})

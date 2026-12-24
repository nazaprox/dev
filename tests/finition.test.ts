import { beforeEach, describe, expect, it } from 'vitest'
import { applyMove, createCube, inverseMove, isCubeSolved } from '../src/games/rubik3x3/cubeState'
import { randomScramble } from '../src/games/rubik3x3/cubeLogic'
import { readBest, saveBest } from '../src/utils/score'

beforeEach(() => localStorage.clear())

describe('résolution et records', () => {
  it('rejouer l’historique à l’envers résout le cube', () => {
    const moves = randomScramble(25)
    const all = [...moves, ...[...moves].reverse().map(inverseMove)]
    expect(isCubeSolved(all.reduce(applyMove, createCube()))).toBe(true)
  })

  it('ne garde que le meilleur temps', () => {
    saveBest('x', 40)
    saveBest('x', 60)
    expect(readBest('x')).toBe(40)
    expect(saveBest('x', 30)).toBe(30)
  })
})

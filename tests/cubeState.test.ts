import { describe, expect, it } from 'vitest'
import { applyMove, createCube, isCubeSolved } from '../src/games/rubik3x3/cubeState'

const run = (moves: string[]) => moves.reduce(applyMove, createCube())

describe('cubeState', () => {
  it('part résolu et un quart de tour le mélange', () => {
    expect(isCubeSolved(createCube())).toBe(true)
    for (const face of 'UDLRFB') expect(isCubeSolved(run([face]))).toBe(false)
  })

  it('revient à l’état résolu après quatre quarts de tour ou l’inverse', () => {
    expect(isCubeSolved(run(['R', 'R', 'R', 'R']))).toBe(true)
    expect(isCubeSolved(run(['F', 'U2', "U2", "F'"]))).toBe(true)
  })

  it('respecte le cycle R U R’ U’ répété six fois', () => {
    const sequence = ['R', 'U', "R'", "U'"]
    expect(isCubeSolved(run(sequence))).toBe(false)
    expect(isCubeSolved(run(Array(6).fill(sequence).flat()))).toBe(true)
  })
})

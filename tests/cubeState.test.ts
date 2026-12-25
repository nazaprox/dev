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

import { dragToMove } from '../src/games/rubik3x3/cubeState'

describe('dragToMove', () => {
  it('glisser vers la droite sur la rangée du haut de la face avant donne U\'', () => {
    expect(dragToMove([0, 1, 1], [0, 0, 1], [1, 0, 0])).toBe("U'")
  })

  it('glisser vers la gauche sur la même rangée donne U', () => {
    expect(dragToMove([0, 1, 1], [0, 0, 1], [-1, 0, 0])).toBe('U')
  })

  it('glisser vers le haut sur la colonne droite de la face avant donne R', () => {
    expect(dragToMove([1, 0, 1], [0, 0, 1], [0, 1, 0])).toBe('R')
  })

  it('ignore un glissement trop court', () => {
    expect(dragToMove([0, 1, 1], [0, 0, 1], [0.05, 0, 0])).toBeNull()
  })

  it('ignore les couches centrales', () => {
    expect(dragToMove([0, 0, 1], [0, 0, 1], [1, 0, 0])).toBeNull()
  })

  it('le coup produit bien le même état que la notation correspondante', () => {
    const fromDrag = applyMove(createCube(), dragToMove([0, 1, 1], [0, 0, 1], [1, 0, 0])!)
    expect(fromDrag).toEqual(applyMove(createCube(), "U'"))
  })
})

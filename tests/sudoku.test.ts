import { describe, expect, it } from 'vitest'
import { CLUES, conflicts, countSolutions, generateSolved, makePuzzle, peersOf, solve } from '../src/games/sudoku/sudokuLogic'

const seeded = (seed: number) => {
  let x = seed
  return () => {
    x = (x * 1664525 + 1013904223) % 4294967296
    return x / 4294967296
  }
}

function isValidComplete(grid: number[]): boolean {
  return grid.every((v, i) => v >= 1 && v <= 9 && peersOf(i).every((p) => grid[p] !== v))
}

describe('sudoku : génération', () => {
  it('une grille générée est complète et valide', () => {
    expect(isValidComplete(generateSolved(seeded(11)))).toBe(true)
  })
  it('chaque case a 20 voisines', () => {
    expect(peersOf(40)).toHaveLength(20)
  })
  it('une grille à trou a bien une solution unique', () => {
    const { puzzle } = makePuzzle('facile', seeded(21))
    expect(countSolutions(puzzle, 2)).toBe(1)
  })
  it('chaque niveau respecte le nombre d’indices visé', () => {
    for (const level of ['facile', 'moyen', 'difficile'] as const) {
      const { puzzle } = makePuzzle(level, seeded(31))
      const clues = puzzle.filter((v) => v !== 0).length
      expect(clues).toBeGreaterThanOrEqual(CLUES[level])
      expect(clues).toBeLessThanOrEqual(CLUES[level] + 2)
    }
  })
  it('la solution du résolveur correspond à la grille de départ', () => {
    const { puzzle, solution } = makePuzzle('moyen', seeded(41))
    expect(solve(puzzle)).toEqual(solution)
  })
})

describe('sudoku : conflits', () => {
  it('signale deux chiffres identiques sur une même ligne', () => {
    const grid = Array(81).fill(0)
    grid[0] = 5
    grid[8] = 5
    expect([...conflicts(grid)].sort((a, b) => a - b)).toEqual([0, 8])
  })
  it('une grille correcte n’a aucun conflit', () => {
    expect(conflicts(generateSolved(seeded(51))).size).toBe(0)
  })
})

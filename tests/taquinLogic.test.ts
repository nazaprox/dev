import { describe, expect, it } from 'vitest'
import { isSolved, moveTile, shuffle, solvedBoard } from '../src/games/taquin/taquinLogic'

describe('taquinLogic', () => {
  it('construit un plateau résolu avec la case vide à la fin', () => {
    expect(solvedBoard(3)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 0])
    expect(isSolved(solvedBoard(4))).toBe(true)
  })

  it('déplace une tuile adjacente dans la case vide', () => {
    const solved = solvedBoard(3)
    const next = moveTile(solved, 3, 5)
    expect(next[5]).toBe(0)
    expect(next[8]).toBe(6)
  })

  it('ignore un coup non adjacent à la case vide', () => {
    const solved = solvedBoard(3)
    expect(moveTile(solved, 3, 0)).toBe(solved)
  })

  it('garde les mêmes tuiles après mélange et ne renvoie pas un plateau résolu', () => {
    const board = shuffle(4)
    expect([...board].sort((a, b) => a - b)).toEqual([...solvedBoard(4)].sort((a, b) => a - b))
    expect(isSolved(board)).toBe(false)
  })
})

describe('taquin sur toutes les tailles', () => {
  for (const size of [3, 4, 5, 6, 7]) {
    it(`mélange une grille ${size}x${size} sans perdre de tuile`, () => {
      const board = shuffle(size)
      expect(board).toHaveLength(size * size)
      expect([...board].sort((a, b) => a - b)).toEqual([...solvedBoard(size)].sort((a, b) => a - b))
      expect(isSolved(board)).toBe(false)
    })
  }
})

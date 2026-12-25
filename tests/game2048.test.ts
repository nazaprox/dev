import { describe, expect, it } from 'vitest'
import { addRandomTile, canMove, hasWon, move, slideLine } from '../src/games/game2048/logic2048'

describe('2048 : fusion d’une ligne', () => {
  it('fusionne une seule fois par tuile', () => {
    expect(slideLine([2, 2, 2, 2])).toEqual({ line: [4, 4, 0, 0], gained: 8 })
  })
  it('ignore les vides avant de fusionner', () => {
    expect(slideLine([2, 0, 2, 4]).line).toEqual([4, 4, 0, 0])
  })
  it('ne fusionne pas des valeurs différentes', () => {
    expect(slideLine([2, 4, 8, 16]).line).toEqual([2, 4, 8, 16])
  })
})

describe('2048 : déplacements', () => {
  it('déplace vers la droite', () => {
    const board = [2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
    const result = move(board, 'right')
    expect(result.board[3]).toBe(2)
    expect(result.moved).toBe(true)
  })
  it('ne fait rien si le coup ne change rien', () => {
    const board = [2, 4, 8, 16, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
    const result = move(board, 'left')
    expect(result.moved).toBe(false)
    expect(result.board).toBe(board)
  })
  it('fusionne verticalement vers le haut', () => {
    const board = [0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0]
    const result = move(board, 'up')
    expect(result.board[0]).toBe(4)
    expect(result.gained).toBe(4)
  })
})

describe('2048 : état de la partie', () => {
  it('ajoute une tuile dans une case vide', () => {
    const board = addRandomTile(Array(16).fill(0), () => 0.5)
    expect(board.filter((v) => v !== 0)).toHaveLength(1)
  })
  it('détecte une grille bloquée et une grille avec un coup possible', () => {
    const blocked = [2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 4, 4, 2, 4, 2]
    expect(canMove(blocked)).toBe(false)
    expect(canMove([2, 2, 4, 8, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])).toBe(true)
  })
  it('détecte la victoire à 2048', () => {
    expect(hasWon([2048, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])).toBe(true)
    expect(hasWon(Array(16).fill(0))).toBe(false)
  })
})

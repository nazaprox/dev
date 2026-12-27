import { describe, expect, it } from 'vitest'
import { feedback, isWin } from '../src/games/mastermind/mastermindLogic'

describe('mastermind : retour de l’essai', () => {
  it('une combinaison exacte donne 4 noirs', () => {
    expect(feedback([0, 1, 2, 3], [0, 1, 2, 3])).toEqual({ black: 4, white: 0 })
    expect(isWin(feedback([0, 1, 2, 3], [0, 1, 2, 3]))).toBe(true)
  })
  it('une couleur bien présente mais mal placée donne un blanc', () => {
    expect(feedback([0, 1, 2, 3], [1, 0, 4, 5])).toEqual({ black: 0, white: 2 })
  })
  it('gère les couleurs répétées sans compter deux fois le même pion', () => {
    expect(feedback([0, 0, 1, 2], [0, 3, 0, 3])).toEqual({ black: 1, white: 1 })
    expect(feedback([0, 0, 0, 0], [1, 1, 1, 1])).toEqual({ black: 0, white: 0 })
  })
  it('un mélange de noirs et de blancs', () => {
    expect(feedback([2, 2, 3, 4], [2, 3, 3, 1])).toEqual({ black: 2, white: 0 })
    expect(feedback([2, 2, 3, 4], [4, 2, 1, 3])).toEqual({ black: 1, white: 2 })
  })
})

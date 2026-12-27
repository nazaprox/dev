import { describe, expect, it } from 'vitest'
import { extendSequence, isCorrectSoFar, isRoundComplete } from '../src/games/simon/simonLogic'

describe('simon', () => {
  it('ajoute un bouton à la séquence', () => {
    expect(extendSequence([1, 2], () => 0.99)).toEqual([1, 2, 3])
    expect(extendSequence([], () => 0)).toEqual([0])
  })
  it('accepte une saisie partielle correcte, refuse une erreur', () => {
    expect(isCorrectSoFar([0, 2, 1], [0, 2])).toBe(true)
    expect(isCorrectSoFar([0, 2, 1], [0, 3])).toBe(false)
  })
  it('un tour est terminé quand toute la séquence est saisie sans erreur', () => {
    expect(isRoundComplete([0, 2, 1], [0, 2, 1])).toBe(true)
    expect(isRoundComplete([0, 2, 1], [0, 2])).toBe(false)
  })
})

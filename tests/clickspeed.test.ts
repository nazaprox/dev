import { describe, expect, it } from 'vitest'
import { clicksPerSecond, rankFor } from '../src/games/clickspeed/clickSpeedLogic'

describe('vitesse de clic', () => {
  it('calcule les clics par seconde avec une décimale', () => {
    expect(clicksPerSecond(50, 5)).toBe(10)
    expect(clicksPerSecond(33, 10)).toBe(3.3)
  })
  it('donne un rang croissant avec la vitesse', () => {
    expect(rankFor(2)).toBe('Escargot')
    expect(rankFor(6)).toBe('Bon clic')
    expect(rankFor(12)).toBe('Machine à clics')
  })
})

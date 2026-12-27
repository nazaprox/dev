import { describe, expect, it } from 'vitest'
import { createDeck, flip, isWon, newGame, resolve } from '../src/games/memory/memoryLogic'

const seeded = (seed: number) => {
  let x = seed
  return () => {
    x = (x * 1664525 + 1013904223) % 4294967296
    return x / 4294967296
  }
}

describe('memory', () => {
  it('crée des paires complètes pour 4×4 et 6×6', () => {
    for (const size of [4, 6] as const) {
      const deck = createDeck(size, seeded(3))
      expect(deck).toHaveLength(size * size)
      const counts = new Map<number, number>()
      for (const c of deck) counts.set(c.pairId, (counts.get(c.pairId) ?? 0) + 1)
      expect([...counts.values()].every((n) => n === 2)).toBe(true)
    }
  })
  it('deux cartes identiques restent visibles', () => {
    const state = newGame(4, seeded(5))
    const a = state.cards[0]
    const b = state.cards.find((c) => c.pairId === a.pairId && c.id !== a.id)!
    const s = flip(flip(state, a.id), b.id)
    expect(s.matched).toEqual(expect.arrayContaining([a.id, b.id]))
    expect(s.moves).toBe(1)
  })
  it('deux cartes différentes se bloquent jusqu’à resolve()', () => {
    const state = newGame(4, seeded(5))
    const a = state.cards[0]
    const other = state.cards.find((c) => c.pairId !== a.pairId)!
    const blocked = flip(flip(state, a.id), other.id)
    expect(blocked.locked).toBe(true)
    expect(flip(blocked, state.cards[1].id).flipped).toEqual(blocked.flipped)
    expect(resolve(blocked).flipped).toEqual([])
  })
  it('la partie est gagnée quand toutes les paires sont trouvées', () => {
    let s = newGame(4, seeded(8))
    for (const pairId of new Set(s.cards.map((c) => c.pairId))) {
      const [a, b] = s.cards.filter((c) => c.pairId === pairId)
      s = flip(flip(s, a.id), b.id)
    }
    expect(isWon(s)).toBe(true)
  })
})

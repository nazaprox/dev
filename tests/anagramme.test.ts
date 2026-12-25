import { describe, expect, it } from 'vitest'
import { pickWord, scramble } from '../src/games/anagramme/anagrammeLogic'
import { WORDS } from '../src/games/anagramme/words'

function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

describe('anagrammes', () => {
  it('choisit un mot de la liste', () => {
    expect(WORDS).toContain(pickWord(seeded(3)))
  })
  it('évite le mot précédent', () => {
    for (let seed = 1; seed < 40; seed++) {
      expect(pickWord(seeded(seed), 'maison')).not.toBe('maison')
    }
  })
  it('garde exactement les mêmes lettres', () => {
    const word = 'chocolat'
    const letters = scramble(word, seeded(9))
    expect([...letters].sort()).toEqual([...word].sort())
  })
  it('ne renvoie pas le mot de départ', () => {
    for (const word of WORDS) {
      expect(scramble(word, seeded(11)).join('')).not.toBe(word)
    }
  })
  it('la liste ne contient que des mots de 4 à 8 lettres, sans accents ni espaces', () => {
    for (const word of WORDS) {
      expect(word).toMatch(/^[a-z]{4,8}$/)
    }
  })
})

import { revealIndices } from '../src/games/anagramme/anagrammeLogic'

describe('révélation', () => {
  it('retrouve les tuiles qui épellent le mot dans le bon ordre', () => {
    const tiles = ['e', 'm', 'a', 'i', 's', 'o', 'n']
    const indices = revealIndices(tiles, 'maison')
    expect(indices.map((i) => tiles[i]).join('')).toBe('maison')
  })
  it('gère les lettres répétées', () => {
    const tiles = ['t', 'e', 't', 'e']
    expect(revealIndices(tiles, 'tete').map((i) => tiles[i]).join('')).toBe('tete')
  })
})

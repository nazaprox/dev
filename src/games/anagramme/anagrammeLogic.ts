import { WORDS } from './words'

export function pickWord(random: () => number = Math.random, exclude?: string): string {
  const pool = WORDS.filter((w) => w !== exclude)
  return pool[Math.floor(random() * pool.length)]
}

// Mélange les lettres, en essayant d'éviter de retrouver le mot de départ.
export function scramble(word: string, random: () => number = Math.random): string[] {
  const letters = word.split('')
  for (let attempt = 0; attempt < 20; attempt++) {
    const shuffled = [...letters]
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
    }
    if (shuffled.join('') !== word) return shuffled
  }
  return letters
}

// Indices des tuiles qui épellent le mot, dans l'ordre, pour l'afficher quand on passe.
export function revealIndices(tiles: string[], word: string): number[] {
  const used = new Set<number>()
  return word.split('').map((letter) => {
    const index = tiles.findIndex((t, i) => t === letter && !used.has(i))
    used.add(index)
    return index
  })
}

export interface Card {
  id: number
  symbol: string
  pairId: number
}

export const SYMBOLS = ['🍎', '🍊', '🍋', '🍇', '🍉', '🍓', '🍒', '🥝', '🍑', '🍍', '🥭', '🫐', '🍌', '🥕', '🌽', '🍄', '🥑', '🍆']

export function shuffleArray<T>(items: T[], random: () => number = Math.random): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

// Grille 4×4 (8 paires) ou 6×6 (18 paires).
export function createDeck(size: 4 | 6, random: () => number = Math.random): Card[] {
  const pairs = (size * size) / 2
  const symbols = shuffleArray(SYMBOLS, random).slice(0, pairs)
  const cards = symbols.flatMap((symbol, pairId) => [
    { symbol, pairId },
    { symbol, pairId },
  ])
  return shuffleArray(cards, random).map((card, id) => ({ ...card, id }))
}

export interface MemoryState {
  cards: Card[]
  flipped: number[]
  matched: number[]
  moves: number
  locked: boolean
}

export function newGame(size: 4 | 6, random: () => number = Math.random): MemoryState {
  return { cards: createDeck(size, random), flipped: [], matched: [], moves: 0, locked: false }
}

// Retourne une carte. Deux cartes retournées forment un coup : identiques, elles restent visibles ; sinon, il faut appeler resolve().
export function flip(state: MemoryState, index: number): MemoryState {
  if (state.locked || state.flipped.includes(index) || state.matched.includes(index)) return state
  const flipped = [...state.flipped, index]
  if (flipped.length < 2) return { ...state, flipped }
  const [a, b] = flipped
  const moves = state.moves + 1
  if (state.cards[a].pairId === state.cards[b].pairId) {
    return { ...state, flipped: [], matched: [...state.matched, a, b], moves }
  }
  return { ...state, flipped, moves, locked: true }
}

export function resolve(state: MemoryState): MemoryState {
  if (!state.locked) return state
  return { ...state, flipped: [], locked: false }
}

export function isWon(state: MemoryState): boolean {
  return state.matched.length === state.cards.length
}

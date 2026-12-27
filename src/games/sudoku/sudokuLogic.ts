// Grille de 81 cases, de gauche à droite, de haut en bas. 0 = case vide.
export type Grid = number[]

export type Difficulty = 'facile' | 'moyen' | 'difficile'

// Nombre d'indices (cases données) visé pour chaque niveau.
export const CLUES: Record<Difficulty, number> = { facile: 38, moyen: 32, difficile: 26 }

export function rowOf(i: number): number {
  return Math.floor(i / 9)
}

export function colOf(i: number): number {
  return i % 9
}

export function boxOf(i: number): number {
  return Math.floor(rowOf(i) / 3) * 3 + Math.floor(colOf(i) / 3)
}

// Les 20 cases qui partagent une ligne, une colonne ou un bloc avec la case i.
export function peersOf(i: number): number[] {
  const r = rowOf(i)
  const c = colOf(i)
  const peers = new Set<number>()
  for (let k = 0; k < 9; k++) {
    peers.add(r * 9 + k)
    peers.add(k * 9 + c)
  }
  const br = Math.floor(r / 3) * 3
  const bc = Math.floor(c / 3) * 3
  for (let dr = 0; dr < 3; dr++) for (let dc = 0; dc < 3; dc++) peers.add((br + dr) * 9 + bc + dc)
  peers.delete(i)
  return [...peers]
}

function canPlace(grid: Grid, i: number, value: number): boolean {
  return peersOf(i).every((p) => grid[p] !== value)
}

// Compte les solutions, en s'arrêtant à limit (on ne veut savoir si la solution est unique).
export function countSolutions(grid: Grid, limit = 2): number {
  const work = [...grid]
  let count = 0
  const search = (): void => {
    if (count >= limit) return
    const empty = work.indexOf(0)
    if (empty === -1) {
      count++
      return
    }
    for (let v = 1; v <= 9; v++) {
      if (canPlace(work, empty, v)) {
        work[empty] = v
        search()
        work[empty] = 0
        if (count >= limit) return
      }
    }
  }
  search()
  return count
}

export function solve(grid: Grid): Grid | null {
  const work = [...grid]
  const search = (): boolean => {
    const empty = work.indexOf(0)
    if (empty === -1) return true
    for (let v = 1; v <= 9; v++) {
      if (canPlace(work, empty, v)) {
        work[empty] = v
        if (search()) return true
        work[empty] = 0
      }
    }
    return false
  }
  return search() ? work : null
}

function shuffled<T>(items: T[], random: () => number): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

// Grille complète et valide, construite par retour arrière avec des chiffres mélangés.
export function generateSolved(random: () => number = Math.random): Grid {
  const grid: Grid = Array(81).fill(0)
  const fill = (i: number): boolean => {
    if (i === 81) return true
    if (grid[i] !== 0) return fill(i + 1)
    for (const v of shuffled([1, 2, 3, 4, 5, 6, 7, 8, 9], random)) {
      if (canPlace(grid, i, v)) {
        grid[i] = v
        if (fill(i + 1)) return true
        grid[i] = 0
      }
    }
    return false
  }
  fill(0)
  return grid
}

// Retire des cases en gardant une seule solution, jusqu'à atteindre le nombre d'indices du niveau.
export function makePuzzle(difficulty: Difficulty, random: () => number = Math.random): { puzzle: Grid; solution: Grid } {
  const solution = generateSolved(random)
  const puzzle = [...solution]
  const target = CLUES[difficulty]
  let clues = 81
  for (const i of shuffled(Array.from({ length: 81 }, (_, k) => k), random)) {
    if (clues <= target) break
    const backup = puzzle[i]
    puzzle[i] = 0
    if (countSolutions(puzzle, 2) === 1) {
      clues--
    } else {
      puzzle[i] = backup
    }
  }
  return { puzzle, solution }
}

// Indices des cases en conflit : même chiffre qu'une autre case de sa ligne, colonne ou bloc.
export function conflicts(grid: Grid): Set<number> {
  const bad = new Set<number>()
  for (let i = 0; i < 81; i++) {
    if (grid[i] === 0) continue
    for (const p of peersOf(i)) {
      if (grid[p] === grid[i]) {
        bad.add(i)
        break
      }
    }
  }
  return bad
}

export function isSolved(grid: Grid, solution: Grid): boolean {
  return grid.every((v, i) => v === solution[i])
}

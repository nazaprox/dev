export type Board = number[]
export type Direction = 'left' | 'right' | 'up' | 'down'

export const SIZE = 4

export function newBoard(): Board {
  return Array(SIZE * SIZE).fill(0)
}

// Fait glisser une ligne vers son début et fusionne les paires identiques (une seule fusion par tuile).
export function slideLine(line: number[]): { line: number[]; gained: number } {
  const values = line.filter((v) => v !== 0)
  const out: number[] = []
  let gained = 0
  for (let i = 0; i < values.length; i++) {
    if (values[i] === values[i + 1]) {
      const merged = values[i] * 2
      out.push(merged)
      gained += merged
      i++
    } else {
      out.push(values[i])
    }
  }
  while (out.length < line.length) out.push(0)
  return { line: out, gained }
}

function lineIndices(dir: Direction): number[][] {
  const result: number[][] = []
  for (let k = 0; k < SIZE; k++) {
    const line: number[] = []
    for (let j = 0; j < SIZE; j++) {
      line.push(dir === 'left' || dir === 'right' ? k * SIZE + j : j * SIZE + k)
    }
    if (dir === 'right' || dir === 'down') line.reverse()
    result.push(line)
  }
  return result
}

export function move(board: Board, dir: Direction): { board: Board; gained: number; moved: boolean } {
  const next = [...board]
  let gained = 0
  for (const cells of lineIndices(dir)) {
    const result = slideLine(cells.map((i) => board[i]))
    gained += result.gained
    cells.forEach((cell, k) => {
      next[cell] = result.line[k]
    })
  }
  const moved = next.some((v, i) => v !== board[i])
  return { board: moved ? next : board, gained, moved }
}

export function addRandomTile(board: Board, random: () => number = Math.random): Board {
  const empty = board.flatMap((v, i) => (v === 0 ? [i] : []))
  if (empty.length === 0) return board
  const index = empty[Math.floor(random() * empty.length)]
  const next = [...board]
  next[index] = random() < 0.9 ? 2 : 4
  return next
}

export function canMove(board: Board): boolean {
  for (let i = 0; i < board.length; i++) {
    if (board[i] === 0) return true
    const col = i % SIZE
    if (col < SIZE - 1 && board[i] === board[i + 1]) return true
    if (i + SIZE < board.length && board[i] === board[i + SIZE]) return true
  }
  return false
}

export function hasWon(board: Board): boolean {
  return board.includes(2048)
}

export type Board = number[]

export function solvedBoard(size: number): Board {
  const total = size * size
  return Array.from({ length: total }, (_, i) => (i + 1) % total)
}

export function blankIndex(board: Board): number {
  return board.indexOf(0)
}

export function neighbors(index: number, size: number): number[] {
  const row = Math.floor(index / size)
  const col = index % size
  const result: number[] = []
  if (row > 0) result.push(index - size)
  if (row < size - 1) result.push(index + size)
  if (col > 0) result.push(index - 1)
  if (col < size - 1) result.push(index + 1)
  return result
}

export function moveTile(board: Board, size: number, index: number): Board {
  const blank = blankIndex(board)
  if (!neighbors(blank, size).includes(index)) return board
  const next = [...board]
  next[blank] = board[index]
  next[index] = 0
  return next
}

export function isSolved(board: Board): boolean {
  return board.every((value, i) => value === (i + 1) % board.length)
}

// On mélange en jouant de vrais coups légaux depuis la solution :
// le résultat est donc toujours résoluble.
export function shuffle(size: number, steps = 300, random: () => number = Math.random): Board {
  let board = solvedBoard(size)
  let previous = -1
  let attempts = 0

  do {
    board = solvedBoard(size)
    previous = -1
    for (let i = 0; i < steps; i++) {
      const blank = blankIndex(board)
      const options = neighbors(blank, size).filter((n) => n !== previous)
      const target = options[Math.floor(random() * options.length)]
      previous = blank
      board = moveTile(board, size, target)
    }
    attempts++
  } while (isSolved(board) && attempts < 10)

  return board
}

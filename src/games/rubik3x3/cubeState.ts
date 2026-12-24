export type Vec = [number, number, number]
export interface Sticker { dir: Vec; color: string }
export interface Cubie { id: number; pos: Vec; stickers: Sticker[] }

// Ordre des faces d'une BoxGeometry : +x, -x, +y, -y, +z, -z
export const DIRECTIONS: Vec[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]
const COLORS = ['#ef4444', '#f97316', '#f8fafc', '#facc15', '#22c55e', '#3b82f6']

// [axe, couche, quarts de tour] pour un mouvement horaire vu depuis la face
const MOVES: Record<string, [number, number, number]> = {
  R: [0, 1, 3], L: [0, -1, 1], U: [1, 1, 3], D: [1, -1, 1], F: [2, 1, 3], B: [2, -1, 1],
}

export function createCube(): Cubie[] {
  const cubies: Cubie[] = []
  for (const x of [-1, 0, 1])
    for (const y of [-1, 0, 1])
      for (const z of [-1, 0, 1]) {
        const pos: Vec = [x, y, z]
        const stickers = DIRECTIONS.flatMap((dir, i) =>
          dir.some((d, axis) => d !== 0 && pos[axis] === d) ? [{ dir, color: COLORS[i] }] : [],
        )
        cubies.push({ id: cubies.length, pos, stickers })
      }
  return cubies
}

function rotate([x, y, z]: Vec, axis: number): Vec {
  if (axis === 0) return [x, -z, y]
  if (axis === 1) return [z, y, -x]
  return [-y, x, z]
}

export function moveInfo(move: string) {
  const [axis, layer, base] = MOVES[move[0]]
  const factor = move[1] === "'" ? 3 : move[1] === '2' ? 2 : 1
  return { axis, layer, turns: (base * factor) % 4 }
}

export function inverseMove(move: string): string {
  if (move[1] === '2') return move
  return move[1] === "'" ? move[0] : `${move}'`
}

export function applyMove(cube: Cubie[], move: string): Cubie[] {
  const { axis, layer, turns } = moveInfo(move)
  return cube.map((cubie) => {
    if (cubie.pos[axis] !== layer) return cubie
    let { pos, stickers } = cubie
    for (let i = 0; i < turns; i++) {
      pos = rotate(pos, axis)
      stickers = stickers.map((s) => ({ ...s, dir: rotate(s.dir, axis) }))
    }
    return { ...cubie, pos, stickers }
  })
}

export function isCubeSolved(cube: Cubie[]): boolean {
  const seen = new Map<string, string>()
  return cube.every((cubie) =>
    cubie.stickers.every((s) => {
      const key = s.dir.map((d) => d + 0).join(',')
      if (!seen.has(key)) seen.set(key, s.color)
      return seen.get(key) === s.color
    }),
  )
}

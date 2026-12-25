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

const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]

function notation(axis: number, layer: number, turns: number): string {
  const key = Object.keys(MOVES).find((k) => MOVES[k][0] === axis && MOVES[k][1] === layer)!
  const base = MOVES[key][2]
  if (turns === base) return key
  if (turns === 2) return `${key}2`
  return `${key}'`
}

// Transforme un glissement sur une face en coup de notation.
// normal : normale de la face touchée ; pos : position du petit cube touché ;
// delta : déplacement du doigt dans l'espace du cube.
export function dragToMove(pos: Vec, normal: Vec, delta: Vec, minDistance = 0.15): string | null {
  const a = normal.findIndex((v) => v !== 0)
  const [t1, t2] = [0, 1, 2].filter((i) => i !== a)
  const slide = Math.abs(delta[t1]) >= Math.abs(delta[t2]) ? t1 : t2
  const axis = slide === t1 ? t2 : t1
  if (Math.abs(delta[slide]) < minDistance) return null

  const layer = pos[axis]
  if (layer === 0) return null // couches centrales : pas de coup dans cette version

  const unit: Vec = [0, 0, 0]
  unit[axis] = 1
  const w = cross(unit, pos)[slide]
  if (w === 0) return null

  const turns = Math.sign(delta[slide]) * Math.sign(w) > 0 ? 1 : 3
  return notation(axis, layer, turns)
}

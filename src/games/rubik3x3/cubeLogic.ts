export const FACES = ['U', 'D', 'L', 'R', 'F', 'B'] as const
export const MODIFIERS = ['', "'", '2'] as const

export type Face = (typeof FACES)[number]

export function randomScramble(
  length = 20,
  random: () => number = Math.random,
): string[] {
  const moves: string[] = []
  let lastFace: Face | null = null

  while (moves.length < length) {
    const face = FACES[Math.floor(random() * FACES.length)]
    if (face === lastFace) continue
    const modifier = MODIFIERS[Math.floor(random() * MODIFIERS.length)]
    moves.push(`${face}${modifier}`)
    lastFace = face
  }

  return moves
}

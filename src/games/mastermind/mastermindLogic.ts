export const COLORS = ['rouge', 'bleu', 'vert', 'jaune', 'orange', 'violet']
export const CODE_LENGTH = 4
export const MAX_TRIES = 10

export type Code = number[]

export function randomCode(random: () => number = Math.random): Code {
  return Array.from({ length: CODE_LENGTH }, () => Math.floor(random() * COLORS.length))
}

// Retourne le nombre de pions bien placés (noirs) et de pions de bonne couleur mal placés (blancs).
// Gère les couleurs répétées : chaque pion du secret ne compte qu'une fois.
export function feedback(secret: Code, guess: Code): { black: number; white: number } {
  let black = 0
  const secretLeft: number[] = []
  const guessLeft: number[] = []
  for (let i = 0; i < CODE_LENGTH; i++) {
    if (secret[i] === guess[i]) black++
    else {
      secretLeft.push(secret[i])
      guessLeft.push(guess[i])
    }
  }
  let white = 0
  for (const color of guessLeft) {
    const at = secretLeft.indexOf(color)
    if (at >= 0) {
      white++
      secretLeft.splice(at, 1)
    }
  }
  return { black, white }
}

export function isWin(fb: { black: number }): boolean {
  return fb.black === CODE_LENGTH
}

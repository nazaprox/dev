export const PADS = 4

// Fréquences de chaque bouton (Hz), pour un son simple généré avec Web Audio.
export const FREQUENCIES = [392, 330, 262, 523]

export function extendSequence(sequence: number[], random: () => number = Math.random): number[] {
  return [...sequence, Math.floor(random() * PADS)]
}

// Vérifie les touches saisies jusqu'ici : elles doivent être le début de la séquence.
export function isCorrectSoFar(sequence: number[], input: number[]): boolean {
  return input.length <= sequence.length && input.every((pad, i) => pad === sequence[i])
}

export function isRoundComplete(sequence: number[], input: number[]): boolean {
  return input.length === sequence.length && isCorrectSoFar(sequence, input)
}

export function bestScore(current: number, stored: number): number {
  return Math.max(current, stored)
}

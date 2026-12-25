export const DURATIONS = [5, 10] as const
export type Duration = (typeof DURATIONS)[number]

export function clicksPerSecond(clicks: number, seconds: number): number {
  return Math.round((clicks / seconds) * 10) / 10
}

export function rankFor(cps: number): string {
  if (cps < 3) return 'Escargot'
  if (cps < 5) return 'Humain tranquille'
  if (cps < 7) return 'Bon clic'
  if (cps < 9) return 'Rapide'
  if (cps < 11) return 'Éclair'
  return 'Machine à clics'
}

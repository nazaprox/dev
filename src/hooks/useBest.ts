import { useEffect } from 'react'
import { readBest, saveBest } from '../utils/score'

// Meilleur temps : affiché tout de suite, et enregistré à la victoire.
export function useBest(key: string, solved: boolean, seconds: number): number | null {
  const stored = readBest(key)
  const best = solved && seconds > 0 && (stored === null || seconds < stored) ? seconds : stored

  useEffect(() => {
    if (solved) saveBest(key, seconds)
  }, [key, solved, seconds])

  return best
}

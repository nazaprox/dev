import { useEffect, useState } from 'react'
import { readBest, saveBest } from '../utils/score'

export function useBest(key: string, solved: boolean, seconds: number) {
  const [best, setBest] = useState<number | null>(() => readBest(key))

  useEffect(() => {
    setBest(solved ? saveBest(key, seconds) : readBest(key))
  }, [key, solved, seconds])

  return best
}

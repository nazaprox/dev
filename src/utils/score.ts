export function formatTime(total: number): string {
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

export function readBest(key: string): number | null {
  try {
    const value = Number(localStorage.getItem(`best:${key}`))
    return value > 0 ? value : null
  } catch {
    return null
  }
}

export function saveBest(key: string, seconds: number): number | null {
  const current = readBest(key)
  if (seconds <= 0 || (current !== null && current <= seconds)) return current
  try {
    localStorage.setItem(`best:${key}`, String(seconds))
  } catch {
    return current
  }
  return seconds
}

// Pour les scores où plus c'est grand, mieux c'est.
export function readHigh(key: string): number {
  try {
    return Number(localStorage.getItem(`high:${key}`)) || 0
  } catch {
    return 0
  }
}

export function saveHigh(key: string, value: number): number {
  const current = readHigh(key)
  if (value <= current) return current
  try {
    localStorage.setItem(`high:${key}`, String(value))
  } catch {
    return current
  }
  return value
}

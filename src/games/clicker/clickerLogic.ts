export interface Generator {
  id: string
  name: string
  baseCost: number
  cps: number
}

export interface Upgrade {
  id: string
  name: string
  cost: number
  power: number
}

export const GENERATORS: Generator[] = [
  { id: 'pelle', name: 'Pelle', baseCost: 15, cps: 0.1 },
  { id: 'ferme', name: 'Ferme', baseCost: 100, cps: 1 },
  { id: 'mine', name: 'Mine', baseCost: 1100, cps: 8 },
  { id: 'usine', name: 'Usine', baseCost: 12000, cps: 47 },
  { id: 'banque', name: 'Banque', baseCost: 130000, cps: 260 },
]

export const UPGRADES: Upgrade[] = [
  { id: 'gants', name: 'Gants renforcés', cost: 50, power: 1 },
  { id: 'gants-pro', name: 'Gants pro', cost: 500, power: 5 },
  { id: 'gants-or', name: 'Gants en or', cost: 5000, power: 25 },
]

export const MAX_OFFLINE_SECONDS = 8 * 3600
const SAVE_KEY = 'clicker:save'

export interface ClickerState {
  coins: number
  total: number
  power: number
  owned: Record<string, number>
  bought: string[]
  savedAt: number
}

export function createClicker(now: number = Date.now()): ClickerState {
  return { coins: 0, total: 0, power: 1, owned: {}, bought: [], savedAt: now }
}

export function owned(state: ClickerState, id: string): number {
  return state.owned[id] ?? 0
}

export function generatorCost(gen: Generator, count: number): number {
  return Math.floor(gen.baseCost * Math.pow(1.15, count))
}

export function perSecond(state: ClickerState): number {
  return GENERATORS.reduce((sum, g) => sum + owned(state, g.id) * g.cps, 0)
}

export function click(state: ClickerState): ClickerState {
  return { ...state, coins: state.coins + state.power, total: state.total + state.power }
}

export function buyGenerator(state: ClickerState, id: string): ClickerState {
  const gen = GENERATORS.find((g) => g.id === id)
  if (!gen) return state
  const cost = generatorCost(gen, owned(state, id))
  if (state.coins < cost) return state
  return { ...state, coins: state.coins - cost, owned: { ...state.owned, [id]: owned(state, id) + 1 } }
}

export function buyUpgrade(state: ClickerState, id: string): ClickerState {
  const upgrade = UPGRADES.find((u) => u.id === id)
  if (!upgrade || state.bought.includes(id) || state.coins < upgrade.cost) return state
  return {
    ...state,
    coins: state.coins - upgrade.cost,
    power: state.power + upgrade.power,
    bought: [...state.bought, id],
  }
}

export function tick(state: ClickerState, seconds: number): ClickerState {
  const gain = perSecond(state) * seconds
  return { ...state, coins: state.coins + gain, total: state.total + gain }
}

// Gain pendant l'absence, plafonné à 8 heures.
export function offlineGain(state: ClickerState, now: number): { state: ClickerState; gained: number } {
  const elapsed = Math.min(Math.max((now - state.savedAt) / 1000, 0), MAX_OFFLINE_SECONDS)
  const gained = perSecond(state) * elapsed
  return { state: { ...state, coins: state.coins + gained, total: state.total + gained, savedAt: now }, gained }
}

export function saveClicker(state: ClickerState, now: number = Date.now()): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...state, savedAt: now }))
  } catch {
    // Stockage indisponible : la partie continue sans sauvegarde.
  }
}

export function loadClicker(now: number = Date.now()): ClickerState {
  try {
    const raw = localStorage.getItem(SAVE_KEY)
    if (!raw) return createClicker(now)
    const data = JSON.parse(raw) as ClickerState
    if (typeof data.coins !== 'number' || typeof data.savedAt !== 'number') return createClicker(now)
    return { ...createClicker(now), ...data }
  } catch {
    return createClicker(now)
  }
}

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
  effect: 'cooling' | 'click'
  amount: number
}

export const GENERATORS: Generator[] = [
  { id: 'pc', name: 'Vieux PC d’occasion', baseCost: 15, cps: 1 },
  { id: 'gpu', name: 'Carte graphique gaming', baseCost: 120, cps: 10 },
  { id: 'rack', name: 'Serveur rack refroidi par air', baseCost: 1200, cps: 85 },
  { id: 'cluster', name: 'Cluster GPU liquide', baseCost: 14000, cps: 650 },
  { id: 'solaire', name: 'Data center solaire / quantique', baseCost: 160000, cps: 5000 },
]

export const UPGRADES: Upgrade[] = [
  { id: 'ventilo', name: 'Ventilateur', cost: 200, effect: 'cooling', amount: 5 },
  { id: 'pate', name: 'Pâte thermique', cost: 2000, effect: 'cooling', amount: 10 },
  { id: 'overclock', name: 'Overclocking', cost: 1000, effect: 'click', amount: 5 },
]

export const OPTIMAL_MIN = 55
export const OPTIMAL_MAX = 80
export const MAX_HEAT = 100
export const HEAT_PER_CLICK = 6
export const BASE_COOLING = 14
export const THROTTLE_SECONDS = 5
export const THROTTLE_RESET_HEAT = 70
export const BOOST_SECONDS = 120
export const EVENT_SECONDS = 10
export const EVENT_GAIN_SECONDS = 30
export const PRESTIGE_AT = 1_000_000
export const VERSIONS = ['v1.0', 'v2.0', 'v3.0', 'v4.0', 'AGI']
export const MAX_OFFLINE_SECONDS = 8 * 3600
const SAVE_KEY = 'cyberferme:save'

export interface FermeEvent {
  id: 'bug' | 'subvention'
  left: number
}

export interface FermeState {
  tokens: number
  total: number
  owned: Record<string, number>
  bought: string[]
  heat: number
  throttle: number
  boost: number
  event: FermeEvent | null
  params: number
  generation: number
  savedAt: number
}

export function createFerme(now: number = Date.now()): FermeState {
  return {
    tokens: 0,
    total: 0,
    owned: {},
    bought: [],
    heat: 40,
    throttle: 0,
    boost: 0,
    event: null,
    params: 0,
    generation: 0,
    savedAt: now,
  }
}

export function owned(s: FermeState, id: string): number {
  return s.owned[id] ?? 0
}

export function generatorCost(gen: Generator, count: number): number {
  return Math.floor(gen.baseCost * Math.pow(1.15, count))
}

function paramMultiplier(s: FermeState): number {
  return 1 + 0.1 * s.params
}

function bonus(s: FermeState, effect: Upgrade['effect']): number {
  return UPGRADES.filter((u) => u.effect === effect && s.bought.includes(u.id)).reduce((sum, u) => sum + u.amount, 0)
}

export function cooling(s: FermeState): number {
  return BASE_COOLING + bonus(s, 'cooling')
}

export function isOptimal(heat: number): boolean {
  return heat >= OPTIMAL_MIN && heat <= OPTIMAL_MAX
}

// Multiplicateur de production : ×2 dans la zone optimale, ×0.5 pendant le throttling, ×3 avec le boost.
export function factor(s: FermeState): number {
  const heat = s.throttle > 0 ? 0.5 : isOptimal(s.heat) ? 2 : 1
  const boost = s.boost > 0 ? 3 : 1
  return heat * boost * paramMultiplier(s)
}

export function rawPerSecond(s: FermeState): number {
  return GENERATORS.reduce((sum, g) => sum + owned(s, g.id) * g.cps, 0)
}

export function perSecond(s: FermeState): number {
  return rawPerSecond(s) * factor(s)
}

export function clickValue(s: FermeState): number {
  return (1 + bonus(s, 'click')) * factor(s)
}

export function click(s: FermeState): FermeState {
  const gain = clickValue(s)
  let heat = s.heat + HEAT_PER_CLICK
  let throttle = s.throttle
  if (heat >= MAX_HEAT) {
    heat = THROTTLE_RESET_HEAT
    throttle = THROTTLE_SECONDS
  }
  return { ...s, tokens: s.tokens + gain, total: s.total + gain, heat, throttle }
}

export function tick(s: FermeState, dt: number): FermeState {
  const gain = perSecond(s) * dt
  let heat = Math.max(0, s.heat - cooling(s) * dt)
  let throttle = Math.max(0, s.throttle - dt)
  let event = s.event
  if (event) {
    const left = event.left - dt
    event = left > 0 ? { ...event, left } : null
  }
  return {
    ...s,
    tokens: s.tokens + gain,
    total: s.total + gain,
    heat,
    throttle,
    boost: Math.max(0, s.boost - dt),
    event,
  }
}

export function buyGenerator(s: FermeState, id: string): FermeState {
  const gen = GENERATORS.find((g) => g.id === id)
  if (!gen) return s
  const cost = generatorCost(gen, owned(s, id))
  if (s.tokens < cost) return s
  return { ...s, tokens: s.tokens - cost, owned: { ...s.owned, [id]: owned(s, id) + 1 } }
}

export function buyUpgrade(s: FermeState, id: string): FermeState {
  const up = UPGRADES.find((u) => u.id === id)
  if (!up || s.bought.includes(id) || s.tokens < up.cost) return s
  return { ...s, tokens: s.tokens - up.cost, bought: [...s.bought, id] }
}

// Point d'accroche pour la publicité récompensée : aujourd'hui, le boost est accordé directement.
export function activateBoost(s: FermeState): FermeState {
  return { ...s, boost: BOOST_SECONDS }
}

export function spawnEvent(s: FermeState, random: () => number = Math.random): FermeState {
  if (s.event) return s
  return { ...s, event: { id: random() < 0.5 ? 'bug' : 'subvention', left: EVENT_SECONDS } }
}

export function claimEvent(s: FermeState): FermeState {
  if (!s.event) return s
  const gain = perSecond(s) * EVENT_GAIN_SECONDS
  return { ...s, event: null, tokens: s.tokens + gain, total: s.total + gain }
}

export function canPrestige(s: FermeState): boolean {
  return s.total >= PRESTIGE_AT
}

export function prestigeGain(total: number): number {
  return Math.floor(Math.sqrt(total / PRESTIGE_AT))
}

export function versionName(generation: number): string {
  return VERSIONS[Math.min(generation, VERSIONS.length - 1)]
}

export function prestige(s: FermeState, now: number = Date.now()): FermeState {
  const gain = prestigeGain(s.total)
  if (gain <= 0) return s
  return { ...createFerme(now), params: s.params + gain, generation: s.generation + 1 }
}

export function offlineGain(s: FermeState, now: number): { state: FermeState; gained: number } {
  const elapsed = Math.min(Math.max((now - s.savedAt) / 1000, 0), MAX_OFFLINE_SECONDS)
  const gained = rawPerSecond(s) * paramMultiplier(s) * elapsed
  return { state: { ...s, tokens: s.tokens + gained, total: s.total + gained, savedAt: now }, gained }
}

export function saveFerme(s: FermeState, now: number = Date.now()): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...s, savedAt: now }))
  } catch {
    // Stockage indisponible : la partie continue sans sauvegarde.
  }
}

export function loadFerme(now: number = Date.now()): FermeState {
  try {
    const raw = localStorage.getItem(SAVE_KEY)
    if (!raw) return createFerme(now)
    const data = JSON.parse(raw) as FermeState
    if (typeof data.tokens !== 'number' || typeof data.savedAt !== 'number') return createFerme(now)
    return { ...createFerme(now), ...data }
  } catch {
    return createFerme(now)
  }
}

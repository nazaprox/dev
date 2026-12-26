// Cyber-Ferme d'IA : toute la logique du jeu, sans React. Les valeurs suivent le document de design.

export type BuildingId = 'script' | 'pc' | 'gpu' | 'baie' | 'cluster' | 'quantum'

export interface Building {
  id: BuildingId
  name: string
  baseCost: number
  tps: number
}

export const BUILDINGS: Building[] = [
  { id: 'script', name: 'Script Python', baseCost: 15, tps: 0.5 },
  { id: 'pc', name: 'PC portable d’occasion', baseCost: 100, tps: 4 },
  { id: 'gpu', name: 'Carte graphique (GPU)', baseCost: 1100, tps: 32 },
  { id: 'baie', name: 'Baie de serveurs', baseCost: 12000, tps: 260 },
  { id: 'cluster', name: 'Cluster IA souverain', baseCost: 130000, tps: 1400 },
  { id: 'quantum', name: 'Processeur quantique', baseCost: 1400000, tps: 7800 },
]

export interface Algo {
  id: string
  name: string
  cost: number
  description: string
  kind: 'double' | 'click' | 'synergy'
  target?: BuildingId
  clickPct?: number
  crit?: number
  from?: BuildingId
  to?: BuildingId
  per?: number
}

export const ALGOS: Algo[] = [
  { id: 'code-opt', name: 'Code optimisé', cost: 100, description: '×2 sur les Scripts', kind: 'double', target: 'script' },
  { id: 'pate', name: 'Pâte thermique neuve', cost: 1000, description: '×2 sur les PC portables', kind: 'double', target: 'pc' },
  { id: 'cuda', name: 'Pilotes CUDA', cost: 11000, description: '×2 sur les GPU', kind: 'double', target: 'gpu' },
  { id: 'liquide', name: 'Refroidissement liquide', cost: 120000, description: '×2 sur les baies', kind: 'double', target: 'baie' },
  { id: 'moe', name: 'Architecture MoE', cost: 1300000, description: '×2 sur les clusters', kind: 'double', target: 'cluster' },
  { id: 'suprem', name: 'Suprématie quantique', cost: 14000000, description: '×2 sur les processeurs quantiques', kind: 'double', target: 'quantum' },
  { id: 'clavier', name: 'Clavier mécanique', cost: 500, description: '+1 % de ta production par clic', kind: 'click', clickPct: 0.01 },
  { id: 'macros', name: 'Macros neuronales', cost: 50000, description: '+3 % de production par clic, 5 % de chance de clic critique ×10', kind: 'click', clickPct: 0.03, crit: 0.05 },
  { id: 'autoapp', name: 'Boucle d’auto-apprentissage', cost: 25000, description: 'Chaque Script augmente la production des GPU de 0,5 %', kind: 'synergy', from: 'script', to: 'gpu', per: 0.005 },
  { id: 'reseau', name: 'Réseau électrique dédié', cost: 500000, description: 'Chaque baie augmente la production des clusters de 1 %', kind: 'synergy', from: 'baie', to: 'cluster', per: 0.01 },
]

export interface Skill {
  id: 'cache' | 'passif' | 'offline'
  name: string
  cost: number
  description: string
}

export const SKILLS: Skill[] = [
  { id: 'cache', name: 'Mémoire cache persistante', cost: 5, description: 'Chaque nouvelle version commence avec 1 000 tokens et 5 scripts' },
  { id: 'passif', name: 'Refroidissement passif', cost: 15, description: 'Zone optimale élargie de 55 à 90 °C, surchauffe ramenée à 2 s' },
  { id: 'offline', name: 'Inférence hors ligne avancée', cost: 30, description: 'Serveurs à 100 % hors ligne, jusqu’à 24 h' },
]

export const HEAT_MIN = 20
export const HEAT_MAX = 100
export const CLICK_HEAT = 3
export const COOLING = 4
export const BLOCK_SECONDS = 5
export const BLOCK_SECONDS_PASSIVE = 2
export const PRESTIGE_AT = 1_000_000
export const VERSIONS = ['v1.0', 'v2.0', 'v3.0', 'v4.0', 'AGI']
export const EVENT_VISIBLE = 12
export const FRENZY_SECONDS = 45
export const QUANTUM_SECONDS = 15
export const OFFLINE_CAP_DEFAULT = 8 * 3600
export const OFFLINE_CAP_SKILL = 24 * 3600
const SAVE_KEY = 'cyberferme:save'
const SUFFIXES = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx']

export type EventId = 'subvention' | 'frenzy' | 'quantum' | 'trap'

export interface FermeEvent {
  id: EventId
  left: number
  x: number
  y: number
}

export interface FermeState {
  tokens: number
  total: number
  clicks: number
  heat: number
  blockLeft: number
  surchauffes: number
  owned: Record<string, number>
  algos: string[]
  skills: string[]
  achievements: string[]
  params: number
  generation: number
  event: FermeEvent | null
  nextEventIn: number
  eventsClaimed: number
  trapSeen: boolean
  frenzy: number
  quantum: number
  savedAt: number
}

export function createFerme(now: number = Date.now()): FermeState {
  return {
    tokens: 0,
    total: 0,
    clicks: 0,
    heat: HEAT_MIN,
    blockLeft: 0,
    surchauffes: 0,
    owned: {},
    algos: [],
    skills: [],
    achievements: [],
    params: 0,
    generation: 0,
    event: null,
    nextEventIn: 90,
    eventsClaimed: 0,
    trapSeen: false,
    frenzy: 0,
    quantum: 0,
    savedAt: now,
  }
}

// Création d'une nouvelle version, avec le bonus de la compétence « cache » si elle est débloquée.
export function startVersion(params: number, generation: number, skills: string[], now: number): FermeState {
  const base = createFerme(now)
  const withCache = skills.includes('cache')
  return {
    ...base,
    params,
    generation,
    skills,
    tokens: withCache ? 1000 : 0,
    total: withCache ? 1000 : 0,
    owned: withCache ? { script: 5 } : {},
  }
}

export function owned(s: FermeState, id: string): number {
  return s.owned[id] ?? 0
}

export function buildingCost(b: Building, count: number): number {
  return Math.floor(b.baseCost * Math.pow(1.15, count))
}

export function milestoneMultiplier(count: number): number {
  let m = 1
  for (const t of [25, 50, 100, 200]) if (count >= t) m *= 2
  return m
}

function unitMultiplier(s: FermeState, id: BuildingId): number {
  let m = milestoneMultiplier(owned(s, id))
  if (ALGOS.some((a) => a.kind === 'double' && a.target === id && s.algos.includes(a.id))) m *= 2
  return m
}

function synergyMultiplier(s: FermeState, id: BuildingId): number {
  let m = 1
  for (const a of ALGOS) {
    if (a.kind === 'synergy' && a.to === id && s.algos.includes(a.id) && a.from && a.per) {
      m *= 1 + a.per * owned(s, a.from)
    }
  }
  return m
}

export function rawTps(s: FermeState): number {
  return BUILDINGS.reduce((sum, b) => sum + owned(s, b.id) * b.tps * unitMultiplier(s, b.id) * synergyMultiplier(s, b.id), 0)
}

export function globalMultiplier(s: FermeState): number {
  return (1 + 0.05 * s.params) * (1 + 0.01 * s.achievements.length)
}

export function optimalRange(s: FermeState): [number, number] {
  return s.skills.includes('passif') ? [55, 90] : [65, 85]
}

export function isOptimal(s: FermeState): boolean {
  const [lo, hi] = optimalRange(s)
  return s.heat >= lo && s.heat <= hi
}

export function isBlocked(s: FermeState): boolean {
  return s.blockLeft > 0
}

export function heatMultiplier(s: FermeState): number {
  if (isBlocked(s)) return 0
  return isOptimal(s) ? 2 : 1
}

export function frenzyMultiplier(s: FermeState): number {
  return s.frenzy > 0 ? 7 : 1
}

// Production par seconde, telle que le joueur la voit.
export function production(s: FermeState): number {
  return rawTps(s) * globalMultiplier(s) * heatMultiplier(s) * frenzyMultiplier(s)
}

// Valeur d'un clic (hors clic critique).
export function clickPower(s: FermeState): number {
  const base = rawTps(s) * globalMultiplier(s)
  const pct = ALGOS.reduce((sum, a) => (a.kind === 'click' && s.algos.includes(a.id) ? sum + (a.clickPct ?? 0) : sum), 0)
  const quantum = s.quantum > 0 ? 77 : 1
  return (1 + base * pct) * heatMultiplier(s) * quantum
}

export function click(s: FermeState, random: () => number = Math.random): FermeState {
  if (isBlocked(s)) return s
  const crit = s.algos.includes('macros') && random() < 0.05 ? 10 : 1
  const gain = clickPower(s) * crit
  const heated = s.heat + CLICK_HEAT
  if (heated >= HEAT_MAX) {
    const block = s.skills.includes('passif') ? BLOCK_SECONDS_PASSIVE : BLOCK_SECONDS
    return { ...s, tokens: s.tokens + gain, total: s.total + gain, clicks: s.clicks + 1, heat: HEAT_MAX, blockLeft: block, surchauffes: s.surchauffes + 1 }
  }
  return { ...s, tokens: s.tokens + gain, total: s.total + gain, clicks: s.clicks + 1, heat: heated }
}

export function rollEvent(random: () => number = Math.random): EventId {
  const r = random()
  if (r < 0.45) return 'subvention'
  if (r < 0.75) return 'frenzy'
  if (r < 0.9) return 'quantum'
  return 'trap'
}

export function claimEvent(s: FermeState): FermeState {
  if (!s.event) return s
  const id = s.event.id
  const base = { ...s, event: null, eventsClaimed: s.eventsClaimed + 1 }
  if (id === 'subvention') {
    const gain = Math.min(0.15 * s.tokens, 1200 * rawTps(s) * globalMultiplier(s))
    return { ...base, tokens: s.tokens + gain, total: s.total + gain }
  }
  if (id === 'frenzy') return { ...base, frenzy: FRENZY_SECONDS }
  if (id === 'quantum') return { ...base, quantum: QUANTUM_SECONDS }
  return { ...base, tokens: s.tokens * 0.95, trapSeen: true }
}

export function tick(s: FermeState, dt: number, random: () => number = Math.random): FermeState {
  const gain = production(s) * dt
  let event = s.event
  let nextEventIn = s.nextEventIn - dt
  if (event) {
    const left = event.left - dt
    event = left > 0 ? { ...event, left } : null
  }
  if (nextEventIn <= 0 && !event) {
    event = { id: rollEvent(random), left: EVENT_VISIBLE, x: 10 + random() * 60, y: 10 + random() * 55 }
    nextEventIn = 90 + random() * 90
  } else if (nextEventIn <= 0) {
    nextEventIn = 90 + random() * 90
  }
  const next: FermeState = {
    ...s,
    tokens: s.tokens + gain,
    total: s.total + gain,
    heat: Math.max(HEAT_MIN, s.heat - COOLING * dt),
    blockLeft: Math.max(0, s.blockLeft - dt),
    frenzy: Math.max(0, s.frenzy - dt),
    quantum: Math.max(0, s.quantum - dt),
    event,
    nextEventIn,
  }
  return { ...next, achievements: evaluateAchievements(next) }
}

// Coût total pour acheter n unités d'un coup.
export function buildingCostN(b: Building, count: number, n: number): number {
  let total = 0
  for (let i = 0; i < n; i++) total += buildingCost(b, count + i)
  return total
}

// Nombre maximum d'unités achetables avec les tokens actuels.
export function maxBuyable(s: FermeState, id: BuildingId): number {
  const b = BUILDINGS.find((x) => x.id === id)
  if (!b) return 0
  const count = owned(s, id)
  let n = 0
  let spent = 0
  while (n < 5000) {
    const next = buildingCost(b, count + n)
    if (spent + next > s.tokens) break
    spent += next
    n++
  }
  return n
}

export function buyBuildingN(s: FermeState, id: BuildingId, n: number): FermeState {
  const b = BUILDINGS.find((x) => x.id === id)
  if (!b || n <= 0) return s
  const cost = buildingCostN(b, owned(s, id), n)
  if (s.tokens < cost) return s
  return { ...s, tokens: s.tokens - cost, owned: { ...s.owned, [id]: owned(s, id) + n } }
}

export function buyBuilding(s: FermeState, id: BuildingId): FermeState {
  return buyBuildingN(s, id, 1)
}

export function buyAlgo(s: FermeState, id: string): FermeState {
  const a = ALGOS.find((x) => x.id === id)
  if (!a || s.algos.includes(id) || s.tokens < a.cost) return s
  return { ...s, tokens: s.tokens - a.cost, algos: [...s.algos, id] }
}

export function buySkill(s: FermeState, id: Skill['id']): FermeState {
  const sk = SKILLS.find((x) => x.id === id)
  if (!sk || s.skills.includes(id)) return s
  const spent = SKILLS.filter((x) => s.skills.includes(x.id)).reduce((sum, x) => sum + x.cost, 0)
  if (s.params - spent < sk.cost) return s
  return { ...s, skills: [...s.skills, id] }
}

export function availableParams(s: FermeState): number {
  return s.params - SKILLS.filter((x) => s.skills.includes(x.id)).reduce((sum, x) => sum + x.cost, 0)
}

export function prestigeGain(total: number): number {
  return Math.floor(Math.sqrt(total / PRESTIGE_AT))
}

// Le seuil grandit de ×100 à chaque version : chaque version dure plus longtemps que la précédente.
export function prestigeThreshold(generation: number): number {
  return PRESTIGE_AT * Math.pow(100, generation)
}

export function canPrestige(s: FermeState): boolean {
  return s.total >= prestigeThreshold(s.generation)
}

export function versionName(generation: number): string {
  return VERSIONS[Math.min(generation, VERSIONS.length - 1)]
}

export function prestige(s: FermeState, now: number = Date.now()): FermeState {
  const gain = prestigeGain(s.total)
  if (gain <= 0) return s
  const next = startVersion(s.params + gain, s.generation + 1, s.skills, now)
  return { ...next, achievements: s.achievements, trapSeen: s.trapSeen, eventsClaimed: s.eventsClaimed, surchauffes: s.surchauffes }
}

export function offlineGain(s: FermeState, now: number): { state: FermeState; gained: number } {
  const skill = s.skills.includes('offline')
  const cap = skill ? OFFLINE_CAP_SKILL : OFFLINE_CAP_DEFAULT
  const rate = skill ? 1 : 0.5
  const elapsed = Math.min(Math.max((now - s.savedAt) / 1000, 0), cap)
  const gained = rawTps(s) * globalMultiplier(s) * rate * elapsed
  return { state: { ...s, tokens: s.tokens + gained, total: s.total + gained, savedAt: now }, gained }
}

interface Achievement {
  id: string
  name: string
  hidden?: boolean
  test: (s: FermeState) => boolean
}

function thresholds(values: number[], make: (v: number) => Omit<Achievement, 'id'> & { key: string }): Achievement[] {
  return values.map((v) => {
    const a = make(v)
    return { id: a.key, name: a.name, test: a.test, hidden: a.hidden }
  })
}

export const ACHIEVEMENTS: Achievement[] = [
  ...thresholds([1e3, 1e4, 1e5, 1e6, 1e7, 1e8, 1e9, 1e10], (v) => ({ key: `total-${v}`, name: `Produire ${formatNumber(v)} tokens`, test: (s) => s.total >= v })),
  ...thresholds([100, 1000, 10000], (v) => ({ key: `clics-${v}`, name: `Cliquer ${v} fois`, test: (s) => s.clicks >= v })),
  ...thresholds([1, 10, 50], (v) => ({ key: `surchauffe-${v}`, name: `Atteindre 100 °C ${v} fois`, test: (s) => s.surchauffes >= v })),
  ...thresholds([1, 10, 100], (v) => ({ key: `gpu-${v}`, name: `Posséder ${v} GPU`, test: (s) => owned(s, 'gpu') >= v })),
  ...thresholds([1, 10], (v) => ({ key: `cluster-${v}`, name: `Posséder ${v} cluster(s) IA`, test: (s) => owned(s, 'cluster') >= v })),
  ...thresholds([1, 3, 5], (v) => ({ key: `version-${v}`, name: `Atteindre la version ${versionName(v)}`, test: (s) => s.generation >= v })),
  ...thresholds([1, 10, 50], (v) => ({ key: `evt-${v}`, name: `Saisir ${v} événement(s)`, test: (s) => s.eventsClaimed >= v })),
  ...thresholds([1, 5], (v) => ({ key: `params-${v}`, name: `Accumuler ${v} paramètre(s)`, test: (s) => s.params >= v })),
  { id: 'algo-1', name: 'Premier algorithme', test: (s) => s.algos.length >= 1 },
  { id: 'algo-all', name: 'Tous les algorithmes', test: (s) => s.algos.length >= ALGOS.length },
  { id: 'palier', name: 'Premier palier atteint', test: (s) => BUILDINGS.some((b) => owned(s, b.id) >= 25) },
  { id: 'piege', name: 'Tu as cliqué sur le piège', hidden: true, test: (s) => s.trapSeen },
  { id: 'skill-1', name: 'Première compétence', test: (s) => s.skills.length >= 1 },
  { id: 'skill-all', name: 'Arbre de compétences complet', test: (s) => s.skills.length >= SKILLS.length },
  { id: 'multi-1', name: 'Frénésie de tokens', test: (s) => s.frenzy > 0 },
]

export function evaluateAchievements(s: FermeState): string[] {
  const unlocked = new Set(s.achievements)
  for (const a of ACHIEVEMENTS) if (a.test(s)) unlocked.add(a.id)
  return [...unlocked]
}

// Format court : 1,25 K, 4,80 M, 9,12 B, 1,05 T…
export function formatNumber(n: number): string {
  if (n < 1000) return Math.floor(n).toLocaleString('fr-FR')
  let k = 0
  let v = n
  while (v >= 1000 && k < SUFFIXES.length - 1) {
    v /= 1000
    k++
  }
  if (k === SUFFIXES.length - 1 && v >= 1000) return n.toExponential(2).replace('.', ',')
  return `${v.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${SUFFIXES[k]}`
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

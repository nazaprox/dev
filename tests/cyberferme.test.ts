import { beforeEach, describe, expect, it } from 'vitest'
import {
  canPrestige,
  BLOCK_SECONDS,
  BLOCK_SECONDS_PASSIVE,
  HEAT_MIN,
  OFFLINE_CAP_DEFAULT,
  PRESTIGE_AT,
  buildingCost,
  buyAlgo,
  buyBuilding,
  buyBuildingN,
  maxBuyable,
  buildingCostN,
  buySkill,
  claimEvent,
  click,
  createFerme,
  formatNumber,
  isBlocked,
  loadFerme,
  milestoneMultiplier,
  offlineGain,
  optimalRange,
  prestige,
  prestigeGain,
  prestigeThreshold,
  production,
  rawTps,
  saveFerme,
  startVersion,
  tick,
  versionName,
  type FermeState,
} from '../src/games/cyberferme/fermeLogic'

beforeEach(() => localStorage.clear())
const with_ = (o: Partial<FermeState>): FermeState => ({ ...createFerme(0), ...o })
const noRandom = () => 0.99

describe('chaleur', () => {
  it('un clic ajoute +3 °C', () => {
    expect(click(with_({ heat: 40 }), noRandom).heat).toBe(43)
  })
  it('la température redescend de 4 °C par seconde', () => {
    expect(tick(with_({ heat: 60 }), 1, noRandom).heat).toBeCloseTo(56, 5)
  })
  it('elle ne descend jamais sous 20 °C', () => {
    expect(tick(with_({ heat: 21 }), 10, noRandom).heat).toBe(HEAT_MIN)
  })
  it('la zone optimale est 65–85 °C et double la production', () => {
    expect(optimalRange(createFerme(0))).toEqual([65, 85])
    const s = with_({ owned: { pc: 10 }, heat: 70 })
    expect(production(s)).toBeCloseTo(rawTps(s) * 2, 5)
  })
  it('la compétence passif élargit la zone à 55–90 °C', () => {
    expect(optimalRange(with_({ skills: ['passif'] }))).toEqual([55, 90])
  })
  it('atteindre 100 °C bloque la puce et compte une surchauffe', () => {
    const s = click(with_({ heat: 98 }), noRandom)
    expect(isBlocked(s)).toBe(true)
    expect(s.blockLeft).toBe(BLOCK_SECONDS)
    expect(s.surchauffes).toBe(1)
  })
  it('pendant le blocage, aucun clic ni production', () => {
    const blocked = with_({ owned: { pc: 5 }, blockLeft: 3 })
    expect(production(blocked)).toBe(0)
    expect(click(blocked, noRandom)).toBe(blocked)
  })
  it('la compétence passif réduit la surchauffe à 2 s', () => {
    const s = click(with_({ heat: 98, skills: ['passif'] }), noRandom)
    expect(s.blockLeft).toBe(BLOCK_SECONDS_PASSIVE)
  })
})

describe('matériel et paliers', () => {
  it('le prix suit 1,15 à la puissance du nombre possédé', () => {
    const pc = { id: 'pc' as const, name: '', baseCost: 100, tps: 4 }
    expect(buildingCost(pc, 0)).toBe(100)
    expect(buildingCost(pc, 10)).toBe(Math.floor(100 * Math.pow(1.15, 10)))
  })
  it('acheter un script augmente la production', () => {
    const s = buyBuilding({ ...createFerme(0), tokens: 100 }, 'script')
    expect(rawTps(s)).toBe(0.5)
  })
  it('chaque palier (25, 50, 100, 200) double la production de l’unité', () => {
    expect(milestoneMultiplier(24)).toBe(1)
    expect(milestoneMultiplier(25)).toBe(2)
    expect(milestoneMultiplier(200)).toBe(16)
  })
  it('un achat impossible ne change rien', () => {
    const s = createFerme(0)
    expect(buyBuilding(s, 'quantum')).toBe(s)
  })
})

describe('algorithmes et synergies', () => {
  it('Code optimisé double les scripts', () => {
    const s = with_({ owned: { script: 10 }, algos: ['code-opt'] })
    expect(rawTps(s)).toBeCloseTo(10 * 0.5 * 2, 5)
  })
  it('Clavier mécanique ajoute 1 % de la production au clic', () => {
    const base = with_({ owned: { pc: 100 }, heat: 40 })
    const withKey = { ...base, algos: ['clavier'] }
    expect(click(withKey, noRandom).tokens).toBeGreaterThan(click(base, noRandom).tokens)
  })
  it('la boucle d’auto-apprentissage augmente les GPU par script', () => {
    const s = with_({ owned: { script: 100, gpu: 1 }, algos: ['autoapp'] })
    const scripts = 100 * 0.5 * milestoneMultiplier(100)
    expect(rawTps(s)).toBeCloseTo(scripts + 32 * (1 + 0.005 * 100), 5)
  })
  it('un algorithme ne s’achète qu’une fois', () => {
    const s = buyAlgo({ ...createFerme(0), tokens: 10000 }, 'pate')
    expect(buyAlgo(s, 'pate')).toBe(s)
  })
})

describe('événements', () => {
  it('la subvention donne 15 % du stock, plafonnée à 20 minutes de production', () => {
    const s = with_({ tokens: 1000, owned: { pc: 10 }, event: { id: 'subvention', left: 5, x: 50, y: 40 } })
    expect(claimEvent(s).tokens).toBeCloseTo(1150, 5)
    const rich = with_({ tokens: 1e12, owned: { pc: 10 }, event: { id: 'subvention', left: 5, x: 50, y: 40 } })
    expect(claimEvent(rich).tokens - 1e12).toBeCloseTo(1200 * rawTps(rich), 3)
  })
  it('sans production, la subvention ne rapporte rien', () => {
    const s = with_({ tokens: 1000, event: { id: 'subvention', left: 5, x: 50, y: 40 } })
    expect(claimEvent(s).tokens).toBe(1000)
  })
  it('la frénésie multiplie la production par 7 pendant 45 s', () => {
    const s = claimEvent(with_({ owned: { pc: 10 }, event: { id: 'frenzy', left: 5, x: 50, y: 40 } }))
    expect(s.frenzy).toBe(45)
    expect(production(s)).toBeGreaterThan(0)
  })
  it('le piège retire 5 % des tokens et se souvient d’avoir été vu', () => {
    const s = claimEvent(with_({ tokens: 1000, event: { id: 'trap', left: 5, x: 50, y: 40 } }))
    expect(s.tokens).toBeCloseTo(950, 5)
    expect(s.trapSeen).toBe(true)
  })
  it('un événement non cliqué disparaît après 12 s', () => {
    const s = tick(with_({ event: { id: 'frenzy', left: 1, x: 50, y: 40 } }), 2, noRandom)
    expect(s.event).toBeNull()
  })
})

describe('réentraînement', () => {
  it('la formule de paramètres suit la racine du total', () => {
    expect(prestigeGain(PRESTIGE_AT - 1)).toBe(0)
    expect(prestigeGain(PRESTIGE_AT * 4)).toBe(2)
  })
  it('le réentraînement garde paramètres et succès, et remet le matériel à zéro', () => {
    const s = with_({ total: PRESTIGE_AT, owned: { pc: 3 }, params: 1, achievements: ['total-1000'] })
    const next = prestige(s, 0)
    expect(next.owned).toEqual({})
    expect(next.params).toBe(2)
    expect(next.achievements).toEqual(['total-1000'])
    expect(next.generation).toBe(1)
  })
  it('la compétence cache commence la version avec 1 000 tokens et 5 scripts', () => {
    const s = startVersion(5, 1, ['cache'], 0)
    expect(s.tokens).toBe(1000)
    expect(s.owned.script).toBe(5)
  })
  it('les versions suivent v1.0 → AGI', () => {
    expect(versionName(1)).toBe('v2.0')
    expect(versionName(9)).toBe('AGI')
  })
  it('une compétence se débloque avec des paramètres disponibles', () => {
    const s = buySkill(with_({ params: 5 }), 'cache')
    expect(s.skills).toEqual(['cache'])
    expect(buySkill(with_({ params: 4 }), 'cache').skills).toEqual([])
  })
})

describe('hors ligne et sauvegarde', () => {
  it('le gain hors ligne est à 50 % et plafonné à 8 h par défaut', () => {
    const s = with_({ owned: { pc: 1 }, savedAt: 0 })
    const { gained } = offlineGain(s, OFFLINE_CAP_DEFAULT * 1000 * 10)
    expect(gained).toBeCloseTo(4 * 0.5 * OFFLINE_CAP_DEFAULT, 3)
  })
  it('la compétence hors ligne passe à 100 % jusqu’à 24 h', () => {
    const s = with_({ owned: { pc: 1 }, savedAt: 0, skills: ['offline'] })
    const { gained } = offlineGain(s, 24 * 3600 * 1000)
    expect(gained).toBeCloseTo(4 * 24 * 3600, 3)
  })
  it('la sauvegarde se recharge à l’identique', () => {
    saveFerme(with_({ tokens: 42, params: 2, owned: { pc: 1 } }), 1000)
    const loaded = loadFerme(2000)
    expect(loaded.tokens).toBe(42)
    expect(loaded.params).toBe(2)
  })
})

describe('affichage des grands nombres', () => {
  it('utilise les suffixes K, M, B, T', () => {
    expect(formatNumber(1250)).toBe('1,25 K')
    expect(formatNumber(4_800_000)).toBe('4,80 M')
    expect(formatNumber(9_120_000_000)).toBe('9,12 B')
    expect(formatNumber(1_050_000_000_000)).toBe('1,05 T')
  })
  it('garde les petits nombres entiers', () => {
    expect(formatNumber(42.7)).toBe('42')
  })
})

describe('achats en quantité', () => {
  it('acheter 10 scripts coûte la somme des 10 prix successifs', () => {
    const script = { id: 'script' as const, name: '', baseCost: 15, tps: 0.5 }
    const s = buyBuildingN({ ...createFerme(0), tokens: 1e9 }, 'script', 10)
    expect(s.owned.script).toBe(10)
    expect(s.tokens).toBeCloseTo(1e9 - buildingCostN(script, 0, 10), 5)
  })
  it('l’achat maximum s’arrête au premier prix trop élevé', () => {
    const n = maxBuyable({ ...createFerme(0), tokens: 1000 }, 'pc')
    const pc = { id: 'pc' as const, name: '', baseCost: 100, tps: 4 }
    expect(buildingCostN(pc, 0, n)).toBeLessThanOrEqual(1000)
    expect(buildingCostN(pc, 0, n + 1)).toBeGreaterThan(1000)
  })
  it('un lot impossible à payer ne change rien', () => {
    const s = createFerme(0)
    expect(buyBuildingN(s, 'pc', 50)).toBe(s)
  })
})

describe('seuil de réentraînement', () => {
  it('chaque version demande cent fois plus de tokens que la précédente', () => {
    expect(prestigeThreshold(0)).toBe(PRESTIGE_AT)
    expect(prestigeThreshold(1)).toBe(PRESTIGE_AT * 100)
    expect(canPrestige(with_({ total: PRESTIGE_AT, generation: 1 }))).toBe(false)
    expect(canPrestige(with_({ total: PRESTIGE_AT * 100, generation: 1 }))).toBe(true)
  })
})

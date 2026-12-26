import { beforeEach, describe, expect, it } from 'vitest'
import {
  BOOST_SECONDS,
  EVENT_GAIN_SECONDS,
  MAX_HEAT,
  PRESTIGE_AT,
  THROTTLE_RESET_HEAT,
  activateBoost,
  buyGenerator,
  buyUpgrade,
  canPrestige,
  claimEvent,
  click,
  createFerme,
  factor,
  loadFerme,
  offlineGain,
  perSecond,
  prestige,
  prestigeGain,
  saveFerme,
  spawnEvent,
  tick,
  versionName,
  type FermeState,
} from '../src/games/cyberferme/fermeLogic'

beforeEach(() => localStorage.clear())

const with_ = (o: Partial<FermeState>): FermeState => ({ ...createFerme(0), ...o })

describe('cyber-ferme : chaleur et production', () => {
  it('la production est doublée dans la zone optimale', () => {
    expect(factor(with_({ heat: 60 }))).toBe(2)
    expect(factor(with_({ heat: 90 }))).toBe(1)
  })
  it('un clic réchauffe le processeur', () => {
    const s = click(with_({ heat: 60 }))
    expect(s.heat).toBeGreaterThan(60)
  })
  it('atteindre 100 °C déclenche le throttling et refroidit le processeur', () => {
    const s = click(with_({ heat: MAX_HEAT - 2 }))
    expect(s.throttle).toBeGreaterThan(0)
    expect(s.heat).toBe(THROTTLE_RESET_HEAT)
    expect(factor(s)).toBe(0.5)
  })
  it('le refroidissement fait baisser la température avec le temps', () => {
    expect(tick(with_({ heat: 80 }), 1).heat).toBeLessThan(80)
  })
})

describe('cyber-ferme : achats et production', () => {
  it('acheter un vieux PC augmente la production', () => {
    const s = buyGenerator({ ...createFerme(0), tokens: 100 }, 'pc')
    expect(perSecond({ ...s, heat: 90 })).toBe(1)
  })
  it('un achat impossible ne change rien', () => {
    const s = createFerme(0)
    expect(buyGenerator(s, 'rack')).toBe(s)
  })
  it('une amélioration de refroidissement baisse la température plus vite', () => {
    const base = with_({ heat: 80, tokens: 3000 })
    const cooled = buyUpgrade(base, 'pate')
    expect(tick(cooled, 1).heat).toBeLessThan(tick(base, 1).heat)
  })
  it('le boost x3 double la production au-dessus de la zone optimale', () => {
    const s = activateBoost(with_({ heat: 90 }))
    expect(s.boost).toBe(BOOST_SECONDS)
    expect(factor(s)).toBe(3)
  })
})

describe('cyber-ferme : événements', () => {
  it('cliquer un événement rapporte 30 secondes de production', () => {
    const s = with_({ owned: { pc: 10 }, heat: 90, event: { id: 'bug', left: 5 } })
    const gained = claimEvent(s).tokens - s.tokens
    expect(gained).toBe(perSecond(s) * EVENT_GAIN_SECONDS)
    expect(claimEvent(s).event).toBeNull()
  })
  it('un événement disparaît après son délai', () => {
    const s = spawnEvent(createFerme(0), () => 0.1)
    expect(tick(s, 11).event).toBeNull()
  })
})

describe('cyber-ferme : réentraînement', () => {
  it('le réentraînement se débloque au seuil', () => {
    expect(canPrestige(with_({ total: PRESTIGE_AT - 1 }))).toBe(false)
    expect(canPrestige(with_({ total: PRESTIGE_AT }))).toBe(true)
  })
  it('le réentraînement remet le matériel à zéro et garde des paramètres', () => {
    const s = with_({ total: PRESTIGE_AT * 4, tokens: 500, owned: { pc: 3 }, params: 1, generation: 0 })
    expect(prestigeGain(s.total)).toBe(2)
    const next = prestige(s, 0)
    expect(next.owned).toEqual({})
    expect(next.tokens).toBe(0)
    expect(next.params).toBe(3)
    expect(next.generation).toBe(1)
  })
  it('les versions suivent l’ordre v1.0 → AGI', () => {
    expect(versionName(0)).toBe('v1.0')
    expect(versionName(1)).toBe('v2.0')
    expect(versionName(10)).toBe('AGI')
  })
})

describe('cyber-ferme : hors ligne et sauvegarde', () => {
  it('le gain hors ligne est calculé sans bonus de chaleur', () => {
    const s = with_({ owned: { pc: 2 }, savedAt: 0 })
    expect(offlineGain(s, 60_000).gained).toBe(120)
  })
  it('la sauvegarde se recharge à l’identique', () => {
    const s = with_({ tokens: 42, owned: { pc: 1 }, params: 2 })
    saveFerme(s, 1000)
    const loaded = loadFerme(2000)
    expect(loaded.tokens).toBe(42)
    expect(loaded.params).toBe(2)
  })
})

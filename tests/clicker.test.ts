import { beforeEach, describe, expect, it } from 'vitest'
import {
  MAX_OFFLINE_SECONDS,
  buyGenerator,
  buyUpgrade,
  click,
  createClicker,
  generatorCost,
  loadClicker,
  offlineGain,
  perSecond,
  saveClicker,
  tick,
} from '../src/games/clicker/clickerLogic'

beforeEach(() => localStorage.clear())

describe('clicker', () => {
  it('un clic rapporte la puissance de clic', () => {
    expect(click(createClicker(0)).coins).toBe(1)
  })
  it('un achat impossible ne change rien', () => {
    const s = createClicker(0)
    expect(buyGenerator(s, 'ferme')).toBe(s)
  })
  it('le coût d’un générateur augmente à chaque achat', () => {
    const gen = { id: 'ferme', name: 'Ferme', baseCost: 100, cps: 1 }
    expect(generatorCost(gen, 1)).toBeGreaterThan(generatorCost(gen, 0))
  })
  it('acheter un générateur augmente les pièces par seconde', () => {
    let s = { ...createClicker(0), coins: 1000 }
    s = buyGenerator(s, 'ferme')
    expect(perSecond(s)).toBe(1)
  })
  it('tick ajoute les pièces produites', () => {
    const s = { ...createClicker(0), owned: { ferme: 2 } }
    expect(tick(s, 10).coins).toBe(20)
  })
  it('une amélioration ne s’achète qu’une fois', () => {
    let s = { ...createClicker(0), coins: 1000 }
    s = buyUpgrade(s, 'gants')
    const again = buyUpgrade(s, 'gants')
    expect(again).toBe(s)
    expect(s.power).toBe(2)
  })
  it('le gain hors ligne est plafonné à 8 heures', () => {
    const s = { ...createClicker(0), owned: { banque: 1 } }
    const { gained } = offlineGain(s, MAX_OFFLINE_SECONDS * 1000 * 10)
    expect(gained).toBe(260 * MAX_OFFLINE_SECONDS)
  })
  it('la sauvegarde se recharge à l’identique', () => {
    const s = { ...createClicker(1000), coins: 42, owned: { pelle: 3 } }
    saveClicker(s, 2000)
    const loaded = loadClicker(3000)
    expect(loaded.coins).toBe(42)
    expect(loaded.owned).toEqual({ pelle: 3 })
  })
})

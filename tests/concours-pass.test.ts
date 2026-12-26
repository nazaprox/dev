import { describe, expect, it } from 'vitest'
import { BADGE_TARGET_CPS, CONTESTS, badgeUnlocked, contestStatus } from '../src/config/contests'
import { PASSES, PAYMENT_ENABLED } from '../src/config/shop'

describe('concours', () => {
  it('le statut suit les dates', () => {
    const c = CONTESTS[0]
    expect(contestStatus(c, new Date('2026-12-01T00:00:00'))).toBe('à venir')
    expect(contestStatus(c, new Date('2027-01-15T00:00:00'))).toBe('en cours')
    expect(contestStatus(c, new Date('2027-02-15T00:00:00'))).toBe('terminé')
  })
  it('aucune récompense n’est promise en argent', () => {
    for (const c of CONTESTS) {
      expect(c.reward.toLowerCase().replace('aucune récompense en argent', '')).not.toMatch(/\$|€|fcfa|argent|espèces|mobile money/)
    }
  })
  it('chaque concours pointe vers un jeu existant', () => {
    const slugs = ['vitesse-clic']
    for (const c of CONTESTS) expect(slugs).toContain(c.gameSlug)
  })
})

describe('boutique', () => {
  it('les paiements sont désactivés par défaut', () => {
    expect(PAYMENT_ENABLED).toBe(false)
  })
  it('les pass ont des prix positifs et des durées croissantes', () => {
    for (const p of PASSES) expect(p.priceFcfa).toBeGreaterThan(0)
    expect(PASSES.map((p) => p.days)).toEqual([...PASSES.map((p) => p.days)].sort((a, b) => a - b))
  })
})

describe('récompense virtuelle', () => {
  it('le badge se débloque à partir de l’objectif', () => {
    expect(badgeUnlocked(BADGE_TARGET_CPS - 0.1)).toBe(false)
    expect(badgeUnlocked(BADGE_TARGET_CPS)).toBe(true)
  })
  it('la récompense est décrite comme virtuelle', () => {
    expect(CONTESTS[0].reward.toLowerCase()).toContain('virtuel')
  })
})

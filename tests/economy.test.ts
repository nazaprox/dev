import { mkdirSync, writeFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  ALGOS,
  BUILDINGS,
  buildingCost,
  buyAlgo,
  buyBuilding,
  canPrestige,
  click,
  prestigeThreshold,
  createFerme,
  isBlocked,
  owned,
  prestige,
  rawTps,
  tick,
  type FermeState,
} from '../src/games/cyberferme/fermeLogic'

// Joueur simulé : il clique pour rester dans la zone optimale, achète les algorithmes dès qu'il peut,
// puis le matériel le moins cher par production. Une seconde de jeu = un pas de simulation.
interface Sample {
  t: number
  tokens: number
  total: number
  tps: number
  generation: number
}

interface Milestones {
  generationTimes: number[]
  firstPurchase: number
  reach1k: number
  reach10k: number
  reach100k: number
  reach1M: number
  firstPrestige: number
}

// Générateur pseudo-aléatoire déterministe : le même scénario donne toujours le même résultat.
function rng(seed: number): () => number {
  let x = seed
  return () => {
    x = (x * 1664525 + 1013904223) % 4294967296
    return x / 4294967296
  }
}

function simulate(seconds: number): { samples: Sample[]; milestones: Milestones; final: FermeState } {
  let s = createFerme(0)
  const rand = rng(42)
  const samples: Sample[] = []
  const m: Milestones = { generationTimes: [], firstPurchase: -1, reach1k: -1, reach10k: -1, reach100k: -1, reach1M: -1, firstPrestige: -1 }
  for (let t = 1; t <= seconds; t++) {
    // Clic humain : environ 7 clics sur 10 quand la puce n'est pas trop chaude, et la surchauffe reste possible.
    if (!isBlocked(s) && s.heat < 80 && rand() < 0.7) s = click(s, rand)
    s = tick(s, 1, rand)
    // Achats : le joueur regarde son écran toutes les 5 secondes.
    if (t % 5 === 0) {
      for (const a of ALGOS) {
        const next = buyAlgo(s, a.id)
        if (next !== s) {
          s = next
          break
        }
      }
      let best: { id: (typeof BUILDINGS)[number]['id']; ratio: number } | null = null
      for (const b of BUILDINGS) {
        const cost = buildingCost(b, owned(s, b.id))
        if (cost <= s.tokens) {
          const ratio = cost / b.tps
          if (!best || ratio < best.ratio) best = { id: b.id, ratio }
        }
      }
      if (best) {
        const before = owned(s, best.id)
        s = buyBuilding(s, best.id)
        if (owned(s, best.id) > before && m.firstPurchase < 0) m.firstPurchase = t
      }
    }
    if (m.reach1k < 0 && s.total >= 1e3) m.reach1k = t
    if (m.reach10k < 0 && s.total >= 1e4) m.reach10k = t
    if (m.reach100k < 0 && s.total >= 1e5) m.reach100k = t
    if (m.reach1M < 0 && s.total >= 1e6) m.reach1M = t
    if (canPrestige(s)) {
      if (m.firstPrestige < 0) m.firstPrestige = t
      m.generationTimes.push(t)
      s = prestige(s, t * 1000)
    }
    if (t % 60 === 0) samples.push({ t, tokens: s.tokens, total: s.total, tps: rawTps(s), generation: s.generation })
  }
  return { samples, milestones: m, final: s }
}

describe('équilibrage du Cyber-Ferme (joueur simulé)', () => {
  const { samples, milestones, final } = simulate(6 * 3600)

  it('la production démarre : premier achat rapide', () => {
    expect(milestones.firstPurchase).toBeGreaterThan(0)
    expect(milestones.firstPurchase).toBeLessThan(120)
  })

  it('la progression ne produit jamais de valeur invalide', () => {
    for (const p of samples) {
      expect(Number.isFinite(p.tokens)).toBe(true)
      expect(p.tokens).toBeGreaterThanOrEqual(0)
    }
    expect(Number.isFinite(final.total)).toBe(true)
  })

  it('le total produit ne diminue jamais au fil du temps, hors réentraînement', () => {
    let last = -1
    for (const p of samples) {
      if (p.generation === samples[0].generation) {
        expect(p.total).toBeGreaterThanOrEqual(last)
        last = p.total
      }
    }
  })

  it('le joueur atteint 1 000 tokens rapidement puis 100 000 dans la première heure', () => {
    expect(milestones.reach1k).toBeGreaterThan(0)
    expect(milestones.reach1k).toBeLessThan(900)
    expect(milestones.reach100k).toBeGreaterThan(0)
    expect(milestones.reach100k).toBeLessThan(3600)
  })

  it('le premier réentraînement arrive entre 5 et 60 minutes pour un joueur actif', () => {
    expect(milestones.firstPrestige).toBeGreaterThan(300)
    expect(milestones.firstPrestige).toBeLessThan(3600)
  })

  it('chaque version dure plus longtemps que la précédente : pas d’emballement', () => {
    const times = [0, ...milestones.generationTimes]
    const gaps = times.slice(1).map((t, i) => t - times[i])
    expect(gaps.length).toBeGreaterThanOrEqual(2)
    for (let i = 1; i < gaps.length; i++) expect(gaps[i]).toBeGreaterThan(gaps[i - 1])
  })

  it('le seuil de la version suivante est multiplié par 100', () => {
    expect(prestigeThreshold(1)).toBe(100_000_000)
    expect(prestigeThreshold(2)).toBe(10_000_000_000)
  })

  it('écrit un rapport pour le graphique si ECONOMY_REPORT est défini', () => {
    if (!process.env.ECONOMY_REPORT) return
    mkdirSync('reports', { recursive: true })
    writeFileSync('reports/economy.json', JSON.stringify({ samples, milestones }, null, 2))
    expect(samples.length).toBeGreaterThan(0)
  })
})

import { describe, expect, it } from 'vitest'
import { estBloque, hashPassword, verifyPassword, origineAutorisee, LIMITE_ECHECS, FENETRE_MS } from '../security.js'
import { depasseQuotaJour, validDepot } from '../banque.js'

describe('mots de passe', () => {
  it('un mot de passe haché se vérifie, un mauvais est refusé', async () => {
    const { stored } = await hashPassword('motdepasse123', 1000)
    expect(stored.startsWith('pbkdf2$1000$')).toBe(true)
    expect(await verifyPassword('motdepasse123', stored)).toBe(true)
    expect(await verifyPassword('autre-mot', stored)).toBe(false)
  })
  it('deux hachages du même mot de passe sont différents (sel aléatoire)', async () => {
    const a = (await hashPassword('motdepasse123', 1000)).stored
    const b = (await hashPassword('motdepasse123', 1000)).stored
    expect(a).not.toBe(b)
  })
  it('un ancien mot de passe (sha256 salé) reste vérifiable', async () => {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('selmotdepasse123'))
    const legacy = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
    expect(await verifyPassword('motdepasse123', legacy, 'sel')).toBe(true)
    expect(await verifyPassword('mauvais', legacy, 'sel')).toBe(false)
  })
})

describe('limitation des tentatives', () => {
  const maintenant = Date.now()
  it('bloque après le nombre maximal d’échecs dans la fenêtre', () => {
    expect(estBloque({ echecs: LIMITE_ECHECS - 1, debut: maintenant }, maintenant)).toBe(false)
    expect(estBloque({ echecs: LIMITE_ECHECS, debut: maintenant }, maintenant)).toBe(true)
  })
  it('se débloque après la fenêtre de temps', () => {
    expect(estBloque({ echecs: LIMITE_ECHECS, debut: maintenant - FENETRE_MS - 1 }, maintenant)).toBe(false)
  })
})

describe('origine des requêtes', () => {
  const env = { PUBLIC_ORIGIN: 'https://pixam-site.pages.dev' }
  const req = (method, origin) => new Request('https://api.example/api/x', { method, headers: origin ? { origin } : {} })
  it('les lectures sont toujours acceptées', () => {
    expect(origineAutorisee(req('GET', 'https://evil.example'), env)).toBe(true)
  })
  it('une écriture venant d’une autre origine est refusée', () => {
    expect(origineAutorisee(req('POST', 'https://evil.example'), env)).toBe(false)
  })
  it('une écriture depuis le site officiel est acceptée', () => {
    expect(origineAutorisee(req('POST', 'https://pixam-site.pages.dev'), env)).toBe(true)
  })
})

describe('banque communautaire', () => {
  it('valide un dépôt correct', () => {
    expect(validDepot({ titre: 'Devoir du 2e trimestre', niveau: 'seconde', matiere: 'mathematiques', annee: '2026' }).errors).toEqual([])
  })
  it('refuse un titre trop court et une année absurde', () => {
    expect(validDepot({ titre: 'ab', niveau: 'seconde', matiere: 'maths' }).errors.length).toBe(1)
    expect(validDepot({ titre: 'Devoir', niveau: 'seconde', matiere: 'maths', annee: 1800 }).errors.join(' ')).toMatch(/Année/)
  })
  it('limite à 5 dépôts par jour', () => {
    expect(depasseQuotaJour(4)).toBe(false)
    expect(depasseQuotaJour(5)).toBe(true)
  })
})

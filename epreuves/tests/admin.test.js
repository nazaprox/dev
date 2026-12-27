import { describe, expect, it } from 'vitest'
import { isAdmin, validCours, validEpreuve, validPdf } from '../admin.js'

describe('rôle administrateur', () => {
  it('seul le rôle admin donne accès au tableau de bord', () => {
    expect(isAdmin({ role: 'admin' })).toBe(true)
    expect(isAdmin({ role: 'eleve' })).toBe(false)
    expect(isAdmin(null)).toBe(false)
  })
})

describe('validation des cours', () => {
  it('accepte un cours complet et nettoie les espaces', () => {
    const { errors, value } = validCours({ titre: '  Chapitre 1 : Calcul dans R  ', niveau: 'seconde', matiere: 'mathematiques', chapitre: '1', ordre: '1' })
    expect(errors).toEqual([])
    expect(value).toEqual({ titre: 'Chapitre 1 : Calcul dans R', niveau: 'seconde', matiere: 'mathematiques', chapitre: 1, ordre: 1 })
  })
  it('refuse un titre trop court et un niveau invalide', () => {
    const { errors } = validCours({ titre: 'ab', niveau: 'Seconde S', matiere: 'maths' })
    expect(errors.length).toBe(2)
  })
  it('chapitre vide accepté, chapitre négatif refusé', () => {
    expect(validCours({ titre: 'Cours test', niveau: 'seconde', matiere: 'maths', chapitre: '' }).errors).toEqual([])
    expect(validCours({ titre: 'Cours test', niveau: 'seconde', matiere: 'maths', chapitre: -1 }).errors.length).toBe(1)
  })
})

describe('validation des PDF', () => {
  it('accepte un fichier qui commence par %PDF-', async () => {
    const file = new File(['%PDF-1.7 contenu'], 'cours.pdf', { type: 'application/pdf' })
    expect(await validPdf(file)).toBeNull()
  })
  it('refuse un fichier sans en-tête PDF', async () => {
    const file = new File(['hello'], 'x.pdf', { type: 'application/pdf' })
    expect(await validPdf(file)).toMatch(/PDF valide/)
  })
  it('refuse un fichier vide ou d’un autre type', async () => {
    expect(await validPdf(new File([], 'x.pdf', { type: 'application/pdf' }))).toMatch(/manquant/)
    expect(await validPdf(new File(['%PDF-'], 'x.png', { type: 'image/png' }))).toMatch(/doit être un PDF/)
  })
})

describe('validation des épreuves', () => {
  const base = {
    slug: 'maths-test-1',
    titre: 'Épreuve test',
    duree_min: 30,
    questions: [
      { id: 'q1', enonce: 'Combien font 2 + 2 ?', type: 'qcm', choix: ['3', '4'], solution: '1', points: 2 },
      { id: 'q2', enonce: 'Donne la valeur de x.', type: 'court', solution: '5', points: 3 },
    ],
  }
  it('accepte une épreuve correcte', () => {
    expect(validEpreuve(base).errors).toEqual([])
  })
  it('refuse une solution QCM hors des choix', () => {
    const bad = { ...base, questions: [{ ...base.questions[0], solution: '5' }] }
    expect(validEpreuve(bad).errors.join(' ')).toMatch(/hors des choix/)
  })
  it('refuse une épreuve sans question ou avec une durée absurde', () => {
    expect(validEpreuve({ ...base, questions: [] }).errors.length).toBeGreaterThan(0)
    expect(validEpreuve({ ...base, duree_min: 1000 }).errors.join(' ')).toMatch(/Durée/)
  })
})

describe('suppression d’épreuve (garde)', () => {
  function fakeEnv(soumissions) {
    const calls = []
    const db = {
      prepare(sql) {
        const stmt = {
          bind: (...args) => ({
            first: async () => {
              if (sql.startsWith('SELECT slug FROM epreuves')) return { slug: args[0] }
              if (sql.includes('FROM resultats')) return { n: soumissions }
              return null
            },
            run: async () => { calls.push(sql); return {} },
          }),
        }
        return stmt
      },
      batch: async (stmts) => { calls.push('batch'); return stmts },
    }
    return { env: { DB: db }, calls }
  }
  it('refuse la suppression si des élèves ont déjà soumis', async () => {
    const { adminDeleteEpreuve } = await import('../admin.js')
    const { env, calls } = fakeEnv(3)
    const res = await adminDeleteEpreuve('maths-1', env)
    expect(res.status).toBe(409)
    expect(calls).toEqual([])
  })
  it('supprime une épreuve sans soumission', async () => {
    const { adminDeleteEpreuve } = await import('../admin.js')
    const { env, calls } = fakeEnv(0)
    const res = await adminDeleteEpreuve('maths-1', env)
    expect(res.status).toBe(200)
    expect(calls).toEqual(['batch'])
  })
})

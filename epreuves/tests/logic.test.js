import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { normalizeAnswer, scoreExam, scoreQuestion } from '../worker.js'

const seed = readFileSync(new URL('../migrations/0002_seed_maths_seconde.sql', import.meta.url), 'utf8')

function parseQuestions() {
  const rows = [...seed.matchAll(/\('(e\d-q\d)', '([^']+)', (\d), '((?:[^']|'')*)', '(qcm|court)', (NULL|'[^]*?'|'\[[^\]]*\]'), '([^']*)', (\d)\)/g)]
  return rows.map((m) => ({
    id: m[1],
    type: m[5],
    choix: m[6] === 'NULL' ? null : JSON.parse(m[6].slice(1, -1).replace(/''/g, "'")),
    solution: m[7],
    points: Number(m[8]),
  }))
}

describe('normalisation des réponses courtes', () => {
  it('ignore espaces, casse et virgule décimale', () => {
    expect(normalizeAnswer(' 5 / 6 ')).toBe('5/6')
    expect(normalizeAnswer('0,5')).toBe('0.5')
    expect(normalizeAnswer('−4')).toBe('-4')
  })
})

describe('notation', () => {
  it('donne les points d’un QCM juste et rien pour un faux', () => {
    const q = { type: 'qcm', solution: '0', points: 2 }
    expect(scoreQuestion(q, '0')).toBe(2)
    expect(scoreQuestion(q, '1')).toBe(0)
  })
  it('accepte une réponse courte équivalente', () => {
    const q = { type: 'court', solution: '5/6', points: 3 }
    expect(scoreQuestion(q, '5/6')).toBe(3)
    expect(scoreQuestion(q, ' 5 / 6')).toBe(3)
    expect(scoreQuestion(q, '4/6')).toBe(0)
  })
  it('calcule le total d’une épreuve, avec les questions sans réponse', () => {
    const questions = [
      { id: 'a', type: 'qcm', solution: '0', points: 2 },
      { id: 'b', type: 'court', solution: '5', points: 3 },
    ]
    expect(scoreExam(questions, { a: '0' })).toEqual({ score: 2, total: 5 })
    expect(scoreExam(questions, { a: '0', b: '5' })).toEqual({ score: 5, total: 5 })
  })
})

describe('données d’exemple', () => {
  const questions = parseQuestions()

  it('contient bien dix questions dans deux épreuves', () => {
    expect(questions).toHaveLength(10)
  })
  it('chaque QCM a une solution qui désigne un choix existant', () => {
    for (const q of questions.filter((x) => x.type === 'qcm')) {
      expect(Number(q.solution)).toBeGreaterThanOrEqual(0)
      expect(Number(q.solution)).toBeLessThan(q.choix.length)
    }
  })
  it('les réponses attendues sont correctes', () => {
    const byId = Object.fromEntries(questions.map((q) => [q.id, q]))
    expect(byId['e1-q1'].choix[Number(byId['e1-q1'].solution)]).toBe('5')
    expect(byId['e1-q2'].solution).toBe('5')
    expect(byId['e1-q3'].choix[Number(byId['e1-q3'].solution)]).toBe('−4')
    expect(byId['e1-q4'].solution).toBe('5/6')
    expect(byId['e2-q1'].choix[Number(byId['e2-q1'].solution)]).toBe('10')
    expect(byId['e2-q2'].solution).toBe('20')
    expect(byId['e2-q4'].solution).toBe('3/4')
    expect(byId['e2-q5'].choix[Number(byId['e2-q5'].solution)]).toBe('25')
  })
})

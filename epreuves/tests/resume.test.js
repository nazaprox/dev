import { describe, expect, it } from 'vitest'
import { ExamSession } from '../session.js'

// Simule le stockage d'un Durable Object, pour tester la reprise sans lancer Wrangler.
function fakeState() {
  const data = new Map()
  return {
    storage: {
      get: async (k) => data.get(k),
      put: async (k, v) => data.set(k, v),
      list: async ({ prefix }) => new Map([...data].filter(([k]) => k.startsWith(prefix))),
    },
  }
}

const call = (obj, path, body = {}) =>
  obj.fetch(new Request(`https://exam${path}`, { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json' } }))

describe('reprise d’une épreuve', () => {
  it('renvoie le début et les réponses déjà saisies après un rechargement', async () => {
    const session = new ExamSession(fakeState())
    await call(session, '/start', { slug: 'x', durationMin: 30 })
    await call(session, '/answer', { questionId: 'e1-q1', value: '0' })
    const res = await call(session, '/state')
    const state = await res.json()
    expect(state.started).toBe(true)
    expect(state.answers).toEqual({ 'e1-q1': '0' })
    expect(state.durationMs).toBe(30 * 60_000)
  })
  it('une épreuve jamais démarrée indique started: false', async () => {
    const session = new ExamSession(fakeState())
    const state = await (await call(session, '/state')).json()
    expect(state.started).toBe(false)
  })
  it('une réponse après la soumission est refusée', async () => {
    const session = new ExamSession(fakeState())
    await call(session, '/start', { slug: 'x', durationMin: 30 })
    await call(session, '/submit')
    const res = await call(session, '/answer', { questionId: 'e1-q1', value: '0' })
    expect(res.status).toBe(409)
  })
})

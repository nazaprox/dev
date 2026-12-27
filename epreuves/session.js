// Durable Object : une tentative d'épreuve pour un élève.
// Il garde l'heure de début, les réponses, et refuse les réponses après la fin du temps imparti.

const GRACE_MS = 5000

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8' } })
}

export class ExamSession {
  constructor(state) {
    this.state = state
  }

  async fetch(request) {
    const url = new URL(request.url)
    const body = request.method === 'POST' ? await request.json() : {}
    const storage = this.state.storage
    const meta = (await storage.get('meta')) ?? null

    if (url.pathname === '/start') {
      if (meta?.submitted) return json({ error: 'Épreuve déjà soumise.' }, 409)
      if (meta) return json(meta) // reprise de la tentative en cours
      const created = {
        slug: body.slug,
        startedAt: Date.now(),
        durationMs: Number(body.durationMin) * 60_000,
        submitted: false,
      }
      await storage.put('meta', created)
      return json(created)
    }

    if (url.pathname === '/answer') {
      if (!meta) return json({ error: 'Épreuve non démarrée.' }, 409)
      if (meta.submitted) return json({ error: 'Épreuve déjà soumise.' }, 409)
      if (Date.now() > meta.startedAt + meta.durationMs + GRACE_MS) {
        return json({ error: 'Le temps est écoulé.' }, 410)
      }
      await storage.put(`a:${body.questionId}`, String(body.value ?? ''))
      return json({ ok: true })
    }

    if (url.pathname === '/submit') {
      if (!meta) return json({ error: 'Épreuve non démarrée.' }, 409)
      if (meta.submitted) return json({ error: 'Épreuve déjà soumise.' }, 409)
      const stored = await storage.list({ prefix: 'a:' })
      const answers = {}
      for (const [key, value] of stored) answers[key.slice(2)] = value
      const finished = { ...meta, submitted: true, submittedAt: Date.now() }
      await storage.put('meta', finished)
      return json({ answers, startedAt: meta.startedAt, submittedAt: finished.submittedAt })
    }

    if (url.pathname === '/state') {
      // Reprise après rechargement : on renvoie le début, la fin et les réponses déjà saisies.
      const stored = await storage.list({ prefix: 'a:' })
      const answers = {}
      for (const [key, value] of stored) answers[key.slice(2)] = value
      return json({ ...(meta ?? { started: false }), started: Boolean(meta), answers })
    }

    return json({ error: 'Route inconnue.' }, 404)
  }
}

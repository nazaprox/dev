import { ExamSession } from './session.js'
import { adminRoute, downloadCours, isAdmin, listCours } from './admin.js'

export { ExamSession }

const SESSION_DAYS = 14
const enc = new TextEncoder()

export function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...extra },
  })
}

export function hex(buffer) {
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export async function sha256(text) {
  return hex(await crypto.subtle.digest('SHA-256', enc.encode(text)))
}

export function randomHex(bytes = 32) {
  const a = new Uint8Array(bytes)
  crypto.getRandomValues(a)
  return hex(a)
}

// Compare deux réponses courtes : espaces, casse et virgule décimale sont ignorés.
export function normalizeAnswer(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(',', '.')
    .replace('−', '-')
}

export function scoreQuestion(question, value) {
  if (question.type === 'qcm') return String(value) === String(question.solution) ? question.points : 0
  return normalizeAnswer(value) === normalizeAnswer(question.solution) ? question.points : 0
}

export function scoreExam(questions, answers) {
  let score = 0
  let total = 0
  for (const q of questions) {
    total += q.points
    score += scoreQuestion(q, answers[q.id])
  }
  return { score, total }
}

export function getCookie(request, name) {
  const header = request.headers.get('cookie') ?? ''
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=')
    if (key === name) return rest.join('=')
  }
  return null
}

function sessionCookie(token, maxAgeDays) {
  return `sid=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAgeDays * 86400}`
}

async function createSession(env, userId) {
  const token = randomHex()
  const expires = Date.now() + SESSION_DAYS * 86400_000
  await env.DB.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)')
    .bind(await sha256(token), userId, expires)
    .run()
  return token
}

async function currentUser(env, request) {
  const token = getCookie(request, 'sid')
  if (!token) return null
  return env.DB.prepare(
    `SELECT u.id, u.email, u.name, u.role FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > ?`,
  )
    .bind(await sha256(token), Date.now())
    .first()
}

async function readBody(request) {
  try {
    return await request.json()
  } catch {
    return null
  }
}

async function register(request, env) {
  const body = await readBody(request)
  const email = String(body?.email ?? '').trim().toLowerCase()
  const name = String(body?.name ?? '').trim()
  const password = String(body?.password ?? '')
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: 'Adresse e-mail invalide.' }, 400)
  if (name.length < 2) return json({ error: 'Indique ton prénom.' }, 400)
  if (password.length < 8) return json({ error: 'Le mot de passe doit contenir au moins 8 caractères.' }, 400)

  const salt = randomHex(16)
  const id = randomHex(12)
  try {
    const role = email === String(env.ADMIN_EMAIL ?? '').toLowerCase() ? 'admin' : 'eleve'
    await env.DB.prepare('INSERT INTO users (id, email, name, salt, pass_hash, created_at, role) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(id, email, name, salt, await sha256(salt + password), Date.now(), role)
      .run()
  } catch {
    return json({ error: 'Un compte existe déjà avec cette adresse.' }, 409)
  }
  const token = await createSession(env, id)
  return json({ id, email, name, role }, 201, { 'set-cookie': sessionCookie(token, SESSION_DAYS) })
}

async function login(request, env) {
  const body = await readBody(request)
  const email = String(body?.email ?? '').trim().toLowerCase()
  const password = String(body?.password ?? '')
  const user = await env.DB.prepare('SELECT id, email, name, salt, pass_hash FROM users WHERE email = ?').bind(email).first()
  if (!user || (await sha256(user.salt + password)) !== user.pass_hash) {
    return json({ error: 'E-mail ou mot de passe incorrect.' }, 401)
  }
  const token = await createSession(env, user.id)
  return json({ id: user.id, email: user.email, name: user.name, role: user.role }, 200, { 'set-cookie': sessionCookie(token, SESSION_DAYS) })
}

async function logout(request, env) {
  const token = getCookie(request, 'sid')
  if (token) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256(token)).run()
  return json({ ok: true }, 200, { 'set-cookie': sessionCookie('', 0) })
}

async function listEpreuves(url, env) {
  const niveau = url.searchParams.get('niveau') ?? 'seconde'
  const matiere = url.searchParams.get('matiere') ?? 'mathematiques'
  const rows = await env.DB.prepare(
    'SELECT slug, titre, niveau, matiere, annee, duree_min FROM epreuves WHERE publiee = 1 AND niveau = ? AND matiere = ? ORDER BY slug',
  )
    .bind(niveau, matiere)
    .all()
  return json({ epreuves: rows.results })
}

async function getEpreuve(slug, env) {
  const epreuve = await env.DB.prepare(
    'SELECT slug, titre, niveau, matiere, annee, duree_min FROM epreuves WHERE slug = ? AND publiee = 1',
  )
    .bind(slug)
    .first()
  if (!epreuve) return json({ error: 'Épreuve introuvable.' }, 404)
  const rows = await env.DB.prepare(
    'SELECT id, ordre, enonce, type, choix, points FROM questions WHERE epreuve_slug = ? ORDER BY ordre',
  )
    .bind(slug)
    .all()
  // Les solutions ne sont jamais envoyées au navigateur.
  const questions = rows.results.map((q) => ({ ...q, choix: q.choix ? JSON.parse(q.choix) : null }))
  return json({ ...epreuve, questions })
}

async function loadQuestions(slug, env) {
  const rows = await env.DB.prepare('SELECT id, type, choix, solution, points FROM questions WHERE epreuve_slug = ? ORDER BY ordre')
    .bind(slug)
    .all()
  return rows.results
}

function examStub(env, userId, slug) {
  return env.EXAM.get(env.EXAM.idFromName(`${userId}:${slug}`))
}

async function forward(stub, path, payload) {
  const res = await stub.fetch(`https://exam${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  })
  return res
}

async function startExam(slug, user, env) {
  const epreuve = await env.DB.prepare('SELECT slug, duree_min FROM epreuves WHERE slug = ? AND publiee = 1').bind(slug).first()
  if (!epreuve) return json({ error: 'Épreuve introuvable.' }, 404)
  const res = await forward(examStub(env, user.id, slug), '/start', { slug, durationMin: epreuve.duree_min })
  return new Response(res.body, { status: res.status, headers: { 'content-type': 'application/json; charset=utf-8' } })
}

async function examState(slug, user, env) {
  const res = await forward(examStub(env, user.id, slug), '/state', {})
  return new Response(res.body, { status: res.status, headers: { 'content-type': 'application/json; charset=utf-8' } })
}

async function answer(slug, request, user, env) {
  const body = await readBody(request)
  const question = await env.DB.prepare('SELECT id FROM questions WHERE id = ? AND epreuve_slug = ?')
    .bind(String(body?.questionId ?? ''), slug)
    .first()
  if (!question) return json({ error: 'Question inconnue pour cette épreuve.' }, 400)
  const res = await forward(examStub(env, user.id, slug), '/answer', { questionId: question.id, value: body.value })
  return new Response(res.body, { status: res.status, headers: { 'content-type': 'application/json; charset=utf-8' } })
}

async function submitExam(slug, user, env) {
  const res = await forward(examStub(env, user.id, slug), '/submit', {})
  if (!res.ok) return new Response(res.body, { status: res.status, headers: { 'content-type': 'application/json; charset=utf-8' } })
  const { answers } = await res.json()
  const questions = await loadQuestions(slug, env)
  const { score, total } = scoreExam(questions, answers)
  await env.DB.prepare('INSERT INTO resultats (id, user_id, epreuve_slug, score, total, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(randomHex(12), user.id, slug, score, total, Date.now())
    .run()
  return json({ score, total })
}

async function route(request, env) {
  const url = new URL(request.url)
  const { pathname } = url
  const method = request.method

  if (pathname === '/api/register' && method === 'POST') return register(request, env)
  if (pathname === '/api/login' && method === 'POST') return login(request, env)
  if (pathname === '/api/logout' && method === 'POST') return logout(request, env)
  if (pathname === '/api/me' && method === 'GET') {
    const user = await currentUser(env, request)
    return user ? json(user) : json({ error: 'Non connecté.' }, 401)
  }
  if (pathname === '/api/cours' && method === 'GET') return listCours(url, env)
  const fichier = pathname.match(/^\/api\/cours\/([a-z0-9-]+)\/fichier$/)
  if (fichier && method === 'GET') return downloadCours(fichier[1], await currentUser(env, request), env)
  if (pathname.startsWith('/api/admin/')) {
    const user = await currentUser(env, request)
    if (!user) return json({ error: 'Connecte-toi pour continuer.' }, 401)
    if (!isAdmin(user)) return json({ error: 'Accès réservé à l’administrateur.' }, 403)
    return adminRoute(request, env, pathname)
  }
  if (pathname === '/api/epreuves' && method === 'GET') return listEpreuves(url, env)

  const match = pathname.match(/^\/api\/epreuves\/([a-z0-9-]+)(?:\/(demarrer|reponse|soumettre|etat))?$/)
  if (!match) return json({ error: 'Route inconnue.' }, 404)
  const [, slug, action] = match

  if (!action && method === 'GET') return getEpreuve(slug, env)

  const user = await currentUser(env, request)
  if (!user) return json({ error: 'Connecte-toi pour continuer.' }, 401)

  if (action === 'demarrer' && method === 'POST') return startExam(slug, user, env)
  if (action === 'reponse' && method === 'POST') return answer(slug, request, user, env)
  if (action === 'soumettre' && method === 'POST') return submitExam(slug, user, env)
  if (action === 'etat' && method === 'GET') return examState(slug, user, env)
  return json({ error: 'Méthode non autorisée.' }, 405)
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url)
    if (pathname.startsWith('/api/')) {
      try {
        return await route(request, env)
      } catch (error) {
        console.error(error)
        return json({ error: 'Erreur interne.' }, 500)
      }
    }
    // Le site statique est servi séparément. En développement, Wrangler fournit les fichiers de site/.
    if (env.ASSETS) return env.ASSETS.fetch(request)
    return new Response('Introuvable', { status: 404 })
  },
}

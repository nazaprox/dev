// Outils de sécurité : mots de passe (PBKDF2), limitation des tentatives, origine des requêtes, en-têtes.

const enc = new TextEncoder()

export const PBKDF2_ITERATIONS_DEFAULT = 100_000
export const LIMITE_ECHECS = 5
export const FENETRE_MS = 15 * 60_000

function hex(buffer) {
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export function randomHex(bytes = 16) {
  const a = new Uint8Array(bytes)
  crypto.getRandomValues(a)
  return hex(a)
}

export async function sha256(text) {
  return hex(await crypto.subtle.digest('SHA-256', enc.encode(text)))
}

// Format stocké : pbkdf2$<itérations>$<sel>$<empreinte>. Les anciens comptes (sha256 salé) restent vérifiables.
export async function hashPassword(password, iterations = PBKDF2_ITERATIONS_DEFAULT) {
  const salt = randomHex(16)
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations }, key, 256)
  return { stored: `pbkdf2$${iterations}$${salt}$${hex(bits)}`, legacy: false }
}

export async function verifyPassword(password, stored, legacySalt) {
  if (stored.startsWith('pbkdf2$')) {
    const [, iterations, salt, expected] = stored.split('$')
    const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits'])
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: Number(iterations) }, key, 256)
    return hex(bits) === expected
  }
  // Ancien format : sha256(sel + mot de passe). Il est remplacé dès la prochaine connexion réussie.
  return (await sha256(legacySalt + password)) === stored
}

// Décide si une clé est bloquée. Pure : facile à tester.
export function estBloque(ligne, maintenant) {
  if (!ligne) return false
  if (maintenant - ligne.debut > FENETRE_MS) return false
  return ligne.echecs >= LIMITE_ECHECS
}

export async function tentativeBloquee(env, cle) {
  const ligne = await env.DB.prepare('SELECT echecs, debut FROM tentatives WHERE cle = ?').bind(cle).first()
  return estBloque(ligne, Date.now())
}

export async function enregistrerEchec(env, cle) {
  const now = Date.now()
  const ligne = await env.DB.prepare('SELECT echecs, debut FROM tentatives WHERE cle = ?').bind(cle).first()
  if (!ligne || now - ligne.debut > FENETRE_MS) {
    await env.DB.prepare('INSERT OR REPLACE INTO tentatives (cle, echecs, debut) VALUES (?, 1, ?)').bind(cle, now).run()
  } else {
    await env.DB.prepare('UPDATE tentatives SET echecs = echecs + 1 WHERE cle = ?').bind(cle).run()
  }
}

export async function effacerEchecs(env, cle) {
  await env.DB.prepare('DELETE FROM tentatives WHERE cle = ?').bind(cle).run()
}

// Les requêtes qui modifient des données doivent venir du site lui-même (protection contre le CSRF).
export function origineAutorisee(request, env) {
  const method = request.method
  if (method === 'GET' || method === 'HEAD') return true
  const origin = request.headers.get('origin')
  if (!origin) return true // requêtes sans navigateur (outils, tests) : la session reste nécessaire
  const autorisees = new Set([new URL(request.url).origin, String(env.PUBLIC_ORIGIN ?? '')])
  return autorisees.has(origin)
}

export const EN_TETES_API = {
  'x-content-type-options': 'nosniff',
  'cache-control': 'no-store',
  'referrer-policy': 'same-origin',
}

// Politique de contenu du site statique (copiée dans site/_headers).
export const POLITIQUE_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data:",
  "frame-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'self'",
].join('; ')

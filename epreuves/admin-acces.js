// Code d'accès administrateur : en plus du compte administrateur, le tableau de bord demande un code.
// Première utilisation : le compte administrateur choisit le code. Ensuite, le code est demandé à chaque session.

import { hashPassword, verifyPassword, sha256, tentativeBloquee, enregistrerEchec, effacerEchecs, PBKDF2_ITERATIONS_DEFAULT } from './security.js'

export const DUREE_ACCES_MS = 2 * 3600_000
const CLE_TENTATIVES = 'acces-admin'

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8' } })

export function acces_valide(adminOkAt, now = Date.now()) {
  return Boolean(adminOkAt) && now - adminOkAt < DUREE_ACCES_MS
}

function cookieSid(request) {
  const header = request.headers.get('cookie') ?? ''
  for (const part of header.split(';')) {
    const [k, ...rest] = part.trim().split('=')
    if (k === 'sid') return rest.join('=')
  }
  return null
}

async function codeConfigure(env) {
  return env.DB.prepare("SELECT valeur FROM config WHERE cle = 'admin_code'").first()
}

export async function etatAcces(env, user) {
  const row = await codeConfigure(env)
  return json({
    connecte: Boolean(user),
    estAdmin: user?.role === 'admin',
    codeConfigure: Boolean(row),
    accesOuvert: Boolean(user?.gateOk),
  })
}

export async function ouvrirAcces(request, env, user) {
  if (!user) return json({ error: 'Connecte-toi avec ton compte pour continuer.' }, 401)
  if (user.role !== 'admin') return json({ error: 'Cet espace est réservé à l’administrateur.' }, 403)
  const body = await request.json().catch(() => null)
  const code = String(body?.code ?? '')
  const iterations = Number(env.PBKDF2_ITERATIONS) || PBKDF2_ITERATIONS_DEFAULT
  const existant = await codeConfigure(env)

  if (!existant) {
    // Première utilisation : seul le compte administrateur peut choisir le code.
    if (String(user.email).toLowerCase() !== String(env.ADMIN_EMAIL ?? '').toLowerCase()) {
      return json({ error: 'Le code n’a pas encore été créé par l’administrateur.' }, 403)
    }
    if (code.length < 8) return json({ error: 'Choisis un code d’au moins 8 caractères.' }, 400)
    const { stored } = await hashPassword(code, iterations)
    await env.DB.prepare("INSERT INTO config (cle, valeur) VALUES ('admin_code', ?)").bind(stored).run()
  } else {
    if (await tentativeBloquee(env, CLE_TENTATIVES)) {
      return json({ error: 'Trop de tentatives. Réessaie dans quelques minutes.' }, 429)
    }
    const ok = await verifyPassword(code, existant.valeur)
    if (!ok) {
      await enregistrerEchec(env, CLE_TENTATIVES)
      return json({ error: 'Code incorrect.' }, 401)
    }
    await effacerEchecs(env, CLE_TENTATIVES)
  }

  const sid = cookieSid(request)
  if (!sid) return json({ error: 'Session introuvable.' }, 401)
  await env.DB.prepare('UPDATE sessions SET admin_ok_at = ? WHERE token_hash = ?').bind(Date.now(), await sha256(sid)).run()
  return json({ ok: true })
}

// Banque d'épreuves communautaire : dépôts en PDF des élèves, validés par l'administrateur avant publication.
// Distincte de Pixam Academy (cours et entraînements), avec ses propres routes et sa propre table.

import { isAdmin, validPdf } from './admin.js'

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8' } })

const TAILLE_MAX_DEPOT = 10 * 1024 * 1024
const DEPOTS_PAR_JOUR = 5
const SLUG = /^[a-z0-9-]{2,30}$/

export function validDepot(input = {}) {
  const titre = String(input.titre ?? '').trim()
  const niveau = String(input.niveau ?? '').trim()
  const matiere = String(input.matiere ?? '').trim()
  const annee = input.annee === '' || input.annee == null ? null : Number(input.annee)
  const errors = []
  if (titre.length < 3 || titre.length > 120) errors.push('Le titre doit contenir entre 3 et 120 caractères.')
  if (!SLUG.test(niveau)) errors.push('Niveau invalide.')
  if (!SLUG.test(matiere)) errors.push('Matière invalide.')
  if (annee !== null && (!Number.isInteger(annee) || annee < 2000 || annee > 2100)) errors.push('Année invalide.')
  return { errors, value: { titre, niveau, matiere, annee } }
}

// Un élève ne peut pas déposer plus de DEPOTS_PAR_JOUR épreuves en 24 heures.
export function depasseQuotaJour(nombreRecents) {
  return nombreRecents >= DEPOTS_PAR_JOUR
}

export async function listDepots(url, env) {
  const niveau = url.searchParams.get('niveau') ?? 'seconde'
  const matiere = url.searchParams.get('matiere') ?? 'mathematiques'
  const rows = await env.DB.prepare(
    `SELECT id, titre, niveau, matiere, annee, auteur_nom, created_at FROM depots
     WHERE statut = 'approuve' AND niveau = ? AND matiere = ? ORDER BY created_at DESC LIMIT 200`,
  )
    .bind(niveau, matiere)
    .all()
  return json({ depots: rows.results })
}

export async function monsDepots(user, env) {
  const rows = await env.DB.prepare(
    'SELECT id, titre, niveau, matiere, annee, statut, motif, created_at FROM depots WHERE auteur_id = ? ORDER BY created_at DESC',
  )
    .bind(user.id)
    .all()
  return json({ depots: rows.results })
}

export async function telechargerDepot(id, user, env) {
  const row = await env.DB.prepare('SELECT fichier_cle, statut, auteur_id FROM depots WHERE id = ?').bind(id).first()
  const autorise = row && (row.statut === 'approuve' || (user && (user.id === row.auteur_id || isAdmin(user))))
  if (!autorise) return json({ error: 'Épreuve introuvable.' }, 404)
  const contenu = await env.FILES.get(row.fichier_cle, { type: 'arrayBuffer' })
  if (!contenu) return json({ error: 'Fichier absent.' }, 404)
  return new Response(contenu, {
    headers: { 'content-type': 'application/pdf', 'content-disposition': 'inline', 'cache-control': 'private, no-store' },
  })
}

export async function deposer(request, user, env) {
  if (user.bloque) return json({ error: 'Ton compte ne peut plus déposer de fichiers.' }, 403)
  const hier = Date.now() - 24 * 3600_000
  const recents = await env.DB.prepare('SELECT COUNT(*) AS n FROM depots WHERE auteur_id = ? AND created_at > ?').bind(user.id, hier).first()
  if (depasseQuotaJour(recents?.n ?? 0)) return json({ error: 'Tu as atteint la limite de 5 dépôts par jour.' }, 429)

  const form = await request.formData()
  const { errors, value } = validDepot(Object.fromEntries(form.entries()))
  if (errors.length) return json({ errors }, 400)
  const pdf = form.get('pdf')
  const probleme = await validPdf(pdf)
  if (probleme) return json({ errors: [probleme] }, 400)
  if (pdf.size > TAILLE_MAX_DEPOT) return json({ errors: ['Le PDF dépasse 10 Mo.'] }, 400)

  const id = crypto.randomUUID()
  const cle = `depots/${id}.pdf`
  await env.FILES.put(cle, await pdf.arrayBuffer())
  await env.DB.prepare(
    'INSERT INTO depots (id, titre, niveau, matiere, annee, fichier_cle, statut, auteur_id, auteur_nom, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
  )
    .bind(id, value.titre, value.niveau, value.matiere, value.annee, cle, 'en_attente', user.id, user.name, Date.now())
    .run()
  return json({ id, statut: 'en_attente' }, 201)
}

export async function supprimerMonDepot(id, user, env) {
  const row = await env.DB.prepare('SELECT fichier_cle, auteur_id FROM depots WHERE id = ?').bind(id).first()
  if (!row || row.auteur_id !== user.id) return json({ error: 'Épreuve introuvable.' }, 404)
  await env.FILES.delete(row.fichier_cle)
  await env.DB.prepare('DELETE FROM depots WHERE id = ?').bind(id).run()
  return json({ ok: true })
}

// Administration : liste de tous les dépôts, validation, refus et suppression.
export async function adminListDepots(env) {
  const rows = await env.DB.prepare(
    'SELECT id, titre, niveau, matiere, annee, statut, motif, auteur_nom, auteur_id, created_at FROM depots ORDER BY statut = \'en_attente\' DESC, created_at DESC',
  ).all()
  return json({ depots: rows.results })
}

export async function adminModererDepot(id, request, env) {
  const body = await request.json().catch(() => null)
  const statut = body?.statut
  if (!['approuve', 'refuse', 'en_attente'].includes(statut)) return json({ errors: ['Statut invalide.'] }, 400)
  const motif = statut === 'refuse' ? String(body?.motif ?? '').trim().slice(0, 200) : null
  if (statut === 'refuse' && motif.length < 3) return json({ errors: ['Indique un motif de refus.'] }, 400)
  const res = await env.DB.prepare('UPDATE depots SET statut = ?, motif = ? WHERE id = ?').bind(statut, motif, id).run()
  if (!res.meta?.changes) return json({ error: 'Épreuve introuvable.' }, 404)
  return json({ ok: true })
}

export async function adminSupprimerDepot(id, env) {
  const row = await env.DB.prepare('SELECT fichier_cle FROM depots WHERE id = ?').bind(id).first()
  if (!row) return json({ error: 'Épreuve introuvable.' }, 404)
  await env.FILES.delete(row.fichier_cle)
  await env.DB.prepare('DELETE FROM depots WHERE id = ?').bind(id).run()
  return json({ ok: true })
}

export async function adminListComptes(env) {
  const rows = await env.DB.prepare(
    'SELECT id, email, name, role, bloque, created_at FROM users ORDER BY created_at DESC LIMIT 500',
  ).all()
  return json({ comptes: rows.results })
}

export async function adminBloquerCompte(id, request, env, moi) {
  const body = await request.json().catch(() => null)
  if (id === moi.id) return json({ error: 'Tu ne peux pas te bloquer toi-même.' }, 400)
  const res = await env.DB.prepare('UPDATE users SET bloque = ? WHERE id = ? AND role != \'admin\'').bind(body?.bloque ? 1 : 0, id).run()
  if (!res.meta?.changes) return json({ error: 'Compte introuvable ou administrateur.' }, 404)
  // Un compte bloqué perd ses sessions.
  if (body?.bloque) await env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(id).run()
  return json({ ok: true })
}

// Détail d'une épreuve de la banque : visible si elle est validée, ou par son auteur et l'administrateur.
export async function detailDepot(id, user, env) {
  const row = await env.DB.prepare(
    'SELECT id, titre, niveau, matiere, annee, auteur_nom, statut, auteur_id FROM depots WHERE id = ?',
  ).bind(id).first()
  const autorise = row && (row.statut === 'approuve' || (user && (user.id === row.auteur_id || isAdmin(user))))
  if (!autorise) return json({ error: 'Épreuve introuvable.' }, 404)
  const { auteur_id, ...depot } = row
  return json({ depot })
}

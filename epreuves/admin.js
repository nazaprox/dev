import { validCoursJson } from './cours-json.js'
// Routes réservées à l'administrateur (tableau de bord) et routes publiques des cours.

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8' } })

const PDF_MAX_BYTES = 25 * 1024 * 1024
const SLUG = /^[a-z0-9-]{2,40}$/

export function isAdmin(user) {
  return user?.role === 'admin'
}

// Valide les champs d'un cours. Renvoie les erreurs et les valeurs nettoyées.
export function validCours(input = {}) {
  const titre = String(input.titre ?? '').trim()
  const niveau = String(input.niveau ?? '').trim()
  const matiere = String(input.matiere ?? '').trim()
  const chapitre = input.chapitre === '' || input.chapitre == null ? null : Number(input.chapitre)
  const ordre = input.ordre === '' || input.ordre == null ? 0 : Number(input.ordre)
  const errors = []
  if (titre.length < 3 || titre.length > 120) errors.push('Le titre doit contenir entre 3 et 120 caractères.')
  if (!SLUG.test(niveau)) errors.push('Niveau invalide (lettres minuscules, chiffres et tirets).')
  if (!SLUG.test(matiere)) errors.push('Matière invalide (lettres minuscules, chiffres et tirets).')
  if (chapitre !== null && (!Number.isInteger(chapitre) || chapitre < 0 || chapitre > 99)) errors.push('Chapitre invalide.')
  if (!Number.isInteger(ordre) || ordre < 0 || ordre > 9999) errors.push('Ordre invalide.')
  return { errors, value: { titre, niveau, matiere, chapitre, ordre } }
}

// Vérifie qu'un fichier est bien un PDF (type déclaré et en-tête %PDF-).
export async function validPdf(file) {
  if (!file || typeof file.arrayBuffer !== 'function' || file.size === 0) return 'Fichier PDF manquant.'
  if (file.size > PDF_MAX_BYTES) return 'Le PDF dépasse 25 Mo.'
  if (file.type && file.type !== 'application/pdf') return 'Le fichier doit être un PDF.'
  const head = new Uint8Array(await file.slice(0, 5).arrayBuffer())
  if (String.fromCharCode(...head) !== '%PDF-') return 'Le fichier n’est pas un PDF valide.'
  return null
}

export const NIVEAUX = ['seconde', 'premiere', 'terminale']
export const MATIERES = ['mathematiques', 'physique-chimie', 'svt', 'francais', 'anglais', 'histoire-geo']
export const TYPES_QUESTION = ['qcm', 'court', 'vrai_faux']

// Questions « vrai ou faux » : stockées comme un QCM à deux choix.
function normaliserQuestion(q) {
  if (q?.type !== 'vrai_faux') return q
  const reponse = String(q.solution).toLowerCase()
  const solution = ['vrai', '0', 'true'].includes(reponse) ? '0' : ['faux', '1', 'false'].includes(reponse) ? '1' : null
  return { ...q, type: 'qcm', choix: ['Vrai', 'Faux'], solution }
}

export function validEpreuve(input = {}) {
  const errors = []
  if (input.niveau && !NIVEAUX.includes(input.niveau)) errors.push('Niveau inconnu.')
  if (input.matiere && !MATIERES.includes(input.matiere)) errors.push('Matière inconnue.')
  const slug = String(input.slug ?? '').trim()
  const titre = String(input.titre ?? '').trim()
  const duree = Number(input.duree_min)
  if (!SLUG.test(slug)) errors.push('Identifiant de l’épreuve invalide.')
  if (titre.length < 3) errors.push('Titre trop court.')
  if (!Number.isInteger(duree) || duree < 5 || duree > 240) errors.push('Durée entre 5 et 240 minutes.')
  const questions = (Array.isArray(input.questions) ? input.questions : []).map(normaliserQuestion)
  if (questions.length === 0) errors.push('Ajoute au moins une question.')
  questions.forEach((q, i) => {
    const n = i + 1
    if (!SLUG.test(String(q.id ?? ''))) errors.push(`Question ${n} : identifiant invalide.`)
    if (String(q.enonce ?? '').trim().length < 5) errors.push(`Question ${n} : énoncé trop court.`)
    if (!['qcm', 'court'].includes(q.type)) errors.push(`Question ${n} : type inconnu.`)
    if (q.type === 'qcm' && q.solution === null) errors.push(`Question ${n} : réponse « vrai » ou « faux » attendue.`)
    if (q.type === 'qcm' && (!Array.isArray(q.choix) || q.choix.length < 2)) errors.push(`Question ${n} : au moins deux choix.`)
    if (q.type === 'qcm' && !(Number(q.solution) >= 0 && Number(q.solution) < (q.choix?.length ?? 0))) errors.push(`Question ${n} : solution hors des choix.`)
    if (!(Number(q.points) >= 1 && Number(q.points) <= 10)) errors.push(`Question ${n} : points entre 1 et 10.`)
  })
  return { errors, questions }
}

export async function listCours(url, env) {
  const niveau = url.searchParams.get('niveau') ?? 'seconde'
  const matiere = url.searchParams.get('matiere') ?? 'mathematiques'
  const rows = await env.DB.prepare(
    'SELECT id, titre, niveau, matiere, chapitre, ordre, type FROM cours WHERE publie = 1 AND niveau = ? AND matiere = ? ORDER BY chapitre, ordre',
  )
    .bind(niveau, matiere)
    .all()
  return json({ cours: rows.results })
}

export async function downloadCours(id, user, env) {
  const row = await env.DB.prepare('SELECT fichier_cle, publie FROM cours WHERE id = ?').bind(id).first()
  if (!row || !row.fichier_cle || (!row.publie && !isAdmin(user))) return json({ error: 'Cours introuvable.' }, 404)
  const contenu = await env.FILES.get(row.fichier_cle, { type: 'arrayBuffer' })
  if (!contenu) return json({ error: 'Fichier absent.' }, 404)
  return new Response(contenu, {
    headers: {
      'content-type': 'application/pdf',
      'content-disposition': 'inline',
      'cache-control': row.publie ? 'public, max-age=3600' : 'private, no-store',
    },
  })
}

export async function adminListCours(env) {
  const rows = await env.DB.prepare(
    'SELECT id, titre, niveau, matiere, chapitre, ordre, publie, type, fichier_cle IS NOT NULL AS has_pdf, contenu IS NOT NULL AS has_json, contenu FROM cours ORDER BY niveau, matiere, chapitre, ordre',
  ).all()
  return json({ cours: rows.results })
}

export async function adminCreateCours(request, env) {
  const form = await request.formData()
  const { errors, value } = validCours(Object.fromEntries(form.entries()))
  if (errors.length) return json({ errors }, 400)
  const type = form.get('type') === 'json' ? 'json' : 'pdf'
  const id = crypto.randomUUID()
  let key = null
  let contenu = null
  if (type === 'json') {
    const { errors: erreursJson, blocs } = validCoursJson(String(form.get('contenu') ?? ''))
    if (erreursJson.length) return json({ errors: erreursJson }, 400)
    contenu = JSON.stringify(blocs)
  } else {
    const pdf = form.get('pdf')
    if (pdf && pdf.size > 0) {
      const problem = await validPdf(pdf)
      if (problem) return json({ errors: [problem] }, 400)
      key = `cours/${id}.pdf`
      await env.FILES.put(key, await pdf.arrayBuffer())
    }
  }
  const publie = (key || contenu) && form.get('publie') === 'on' ? 1 : 0
  await env.DB.prepare(
    'INSERT INTO cours (id, titre, niveau, matiere, chapitre, ordre, fichier_cle, publie, created_at, type, contenu) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
  )
    .bind(id, value.titre, value.niveau, value.matiere, value.chapitre, value.ordre, key, publie, Date.now(), type, contenu)
    .run()
  return json({ id, publie: Boolean(publie) }, 201)
}

export async function adminUpdateCours(id, request, env) {
  const body = await request.json().catch(() => null)
  if (!body) return json({ error: 'Corps invalide.' }, 400)
  const current = await env.DB.prepare('SELECT * FROM cours WHERE id = ?').bind(id).first()
  if (!current) return json({ error: 'Cours introuvable.' }, 404)
  const merged = validCours({ ...current, ...body })
  if (merged.errors.length) return json({ errors: merged.errors }, 400)
  let contenu = current.contenu
  if (typeof body.contenu === 'string') {
    const { errors: erreursJson, blocs } = validCoursJson(body.contenu)
    if (erreursJson.length) return json({ errors: erreursJson }, 400)
    contenu = JSON.stringify(blocs)
    await env.DB.prepare('UPDATE cours SET contenu = ? WHERE id = ?').bind(contenu, id).run()
  }
  const publie = body.publie === undefined ? current.publie : body.publie ? 1 : 0
  if (publie && !current.fichier_cle && !contenu) return json({ errors: ['Ajoute un PDF ou un contenu JSON avant de publier.'] }, 400)
  await env.DB.prepare(
    'UPDATE cours SET titre = ?, niveau = ?, matiere = ?, chapitre = ?, ordre = ?, publie = ? WHERE id = ?',
  )
    .bind(merged.value.titre, merged.value.niveau, merged.value.matiere, merged.value.chapitre, merged.value.ordre, publie, id)
    .run()
  return json({ ok: true, publie: Boolean(publie) })
}

export async function adminDeleteCours(id, env) {
  const current = await env.DB.prepare('SELECT fichier_cle FROM cours WHERE id = ?').bind(id).first()
  if (!current) return json({ error: 'Cours introuvable.' }, 404)
  if (current.fichier_cle) await env.FILES.delete(current.fichier_cle)
  await env.DB.prepare('DELETE FROM cours WHERE id = ?').bind(id).run()
  return json({ ok: true })
}

export async function adminUploadPdf(id, request, env) {
  const current = await env.DB.prepare('SELECT id FROM cours WHERE id = ?').bind(id).first()
  if (!current) return json({ error: 'Cours introuvable.' }, 404)
  const form = await request.formData()
  const pdf = form.get('pdf')
  const problem = await validPdf(pdf)
  if (problem) return json({ errors: [problem] }, 400)
  const key = `cours/${id}.pdf`
  await env.FILES.put(key, await pdf.arrayBuffer())
  await env.DB.prepare('UPDATE cours SET fichier_cle = ? WHERE id = ?').bind(key, id).run()
  return json({ ok: true })
}

export async function adminCreateEpreuve(request, env) {
  const body = await request.json().catch(() => null)
  if (!body) return json({ error: 'Corps invalide.' }, 400)
  const { errors, questions } = validEpreuve(body)
  if (errors.length) return json({ errors }, 400)
  const exists = await env.DB.prepare('SELECT slug FROM epreuves WHERE slug = ?').bind(body.slug).first()
  if (exists) return json({ errors: ['Cette épreuve existe déjà.'] }, 409)
  const statements = [
    env.DB.prepare(
      'INSERT INTO epreuves (slug, titre, niveau, matiere, annee, duree_min, publiee) VALUES (?, ?, ?, ?, ?, ?, ?)',
    ).bind(
      body.slug,
      String(body.titre).trim(),
      String(body.niveau ?? 'seconde'),
      String(body.matiere ?? 'mathematiques'),
      Number(body.annee) || null,
      Number(body.duree_min),
      body.publiee ? 1 : 0,
    ),
    ...questions.map((q, i) =>
      env.DB.prepare(
        'INSERT INTO questions (id, epreuve_slug, ordre, enonce, type, choix, solution, points) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      ).bind(q.id, body.slug, i + 1, String(q.enonce).trim(), q.type, q.choix ? JSON.stringify(q.choix) : null, String(q.solution), Number(q.points)),
    ),
  ]
  await env.DB.batch(statements)
  return json({ ok: true, slug: body.slug }, 201)
}

export async function adminListEpreuves(env) {
  const rows = await env.DB.prepare(
    'SELECT e.slug, e.titre, e.niveau, e.matiere, e.duree_min, e.publiee, (SELECT COUNT(*) FROM questions q WHERE q.epreuve_slug = e.slug) AS questions FROM epreuves e ORDER BY e.slug',
  ).all()
  return json({ epreuves: rows.results })
}

export async function adminSetEpreuvePublished(slug, request, env) {
  const body = await request.json().catch(() => null)
  const exists = await env.DB.prepare('SELECT slug FROM epreuves WHERE slug = ?').bind(slug).first()
  if (!exists) return json({ error: 'Épreuve introuvable.' }, 404)
  await env.DB.prepare('UPDATE epreuves SET publiee = ? WHERE slug = ?').bind(body?.publiee ? 1 : 0, slug).run()
  return json({ ok: true })
}

// Suppression d'une épreuve. Refusée si des élèves l'ont déjà soumise : on la masque alors plutôt que de perdre les résultats.
export async function adminDeleteEpreuve(slug, env) {
  const exists = await env.DB.prepare('SELECT slug FROM epreuves WHERE slug = ?').bind(slug).first()
  if (!exists) return json({ error: 'Épreuve introuvable.' }, 404)
  const soumissions = await env.DB.prepare('SELECT COUNT(*) AS n FROM resultats WHERE epreuve_slug = ?').bind(slug).first()
  if ((soumissions?.n ?? 0) > 0) {
    return json({ errors: ['Des élèves ont déjà soumis cette épreuve : masque-la plutôt que de la supprimer.'] }, 409)
  }
  await env.DB.batch([
    env.DB.prepare('DELETE FROM questions WHERE epreuve_slug = ?').bind(slug),
    env.DB.prepare('DELETE FROM epreuves WHERE slug = ?').bind(slug),
  ])
  return json({ ok: true })
}

export async function adminStats(env) {
  const row = await env.DB.prepare(
    `SELECT
       (SELECT COUNT(*) FROM users) AS comptes,
       (SELECT COUNT(*) FROM resultats) AS soumissions,
       (SELECT COUNT(*) FROM epreuves WHERE publiee = 1) AS epreuves_publiees,
       (SELECT COUNT(*) FROM cours WHERE publie = 1) AS cours_publies`,
  ).first()
  return json(row)
}

// Aiguillage des routes d'administration (/api/admin/...). L'appelant a déjà vérifié le rôle.
export async function adminRoute(request, env, pathname) {
  const method = request.method
  const cours = pathname.match(/^\/api\/admin\/cours(?:\/([a-z0-9-]+)(\/pdf)?)?$/)
  if (cours) {
    const id = cours[1]
    if (!id && method === 'GET') return adminListCours(env)
    if (!id && method === 'POST') return adminCreateCours(request, env)
    if (id && cours[2] && method === 'POST') return adminUploadPdf(id, request, env)
    if (id && method === 'PATCH') return adminUpdateCours(id, request, env)
    if (id && method === 'DELETE') return adminDeleteCours(id, env)
  }
  const epreuves = pathname.match(/^\/api\/admin\/epreuves(?:\/([a-z0-9-]+))?$/)
  if (epreuves) {
    const slug = epreuves[1]
    if (!slug && method === 'GET') return adminListEpreuves(env)
    if (!slug && method === 'POST') return adminCreateEpreuve(request, env)
    if (slug && method === 'PATCH') return adminSetEpreuvePublished(slug, request, env)
    if (slug && method === 'DELETE') return adminDeleteEpreuve(slug, env)
  }
  if (pathname === '/api/admin/stats' && method === 'GET') return adminStats(env)
  return json({ error: 'Route inconnue.' }, 404)
}

// Détail d'un cours : visible s'il est publié, ou pour l'administrateur.
export async function detailCours(id, user, env) {
  const row = await env.DB.prepare(
    'SELECT id, titre, niveau, matiere, chapitre, ordre, publie, type, fichier_cle IS NOT NULL AS has_pdf, contenu FROM cours WHERE id = ?',
  ).bind(id).first()
  if (!row || (!row.publie && !isAdmin(user))) return json({ error: 'Cours introuvable.' }, 404)
  const { contenu, ...meta } = row
  return json({ cours: { ...meta, blocs: contenu ? JSON.parse(contenu) : null } })
}

import { api, currentUser } from './app.js'

const $ = (id) => document.getElementById(id)
const text = (el, value) => { el.textContent = value; return el }

async function adminFetch(path, options = {}) {
  const res = await fetch(`/api${path}`, {
    method: options.method ?? 'GET',
    headers: options.body && !(options.body instanceof FormData) ? { 'content-type': 'application/json' } : {},
    body: options.body instanceof FormData ? options.body : options.body ? JSON.stringify(options.body) : undefined,
    credentials: 'same-origin',
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error((data.errors ?? [data.error]).filter(Boolean).join(' '))
  return data
}

async function loadStats() {
  const s = await adminFetch('/admin/stats')
  const box = $('stats')
  box.innerHTML = ''
  for (const [label, value] of [['Comptes', s.comptes], ['Soumissions', s.soumissions], ['Épreuves publiées', s.epreuves_publiees], ['Cours publiés', s.cours_publies]]) {
    const card = document.createElement('div')
    card.className = 'card'
    card.append(text(document.createElement('p'), label), text(Object.assign(document.createElement('p'), { className: 'muted' }), String(value)))
    box.append(card)
  }
}

async function loadCours() {
  const { cours } = await adminFetch('/admin/cours')
  const list = $('liste-cours')
  list.innerHTML = ''
  if (!cours.length) list.append(text(document.createElement('p'), 'Aucun cours pour le moment.'))
  for (const c of cours) {
    const row = document.createElement('div')
    row.className = 'row'
    row.style.borderTop = '1px solid var(--line)'
    row.style.padding = '0.6rem 0'
    const title = text(document.createElement('strong'), c.titre)
    const info = text(document.createElement('span'), ` · ${c.niveau} · ${c.matiere}${c.chapitre ? ` · ch. ${c.chapitre}` : ''} · ${c.has_pdf ? 'PDF joint' : 'sans PDF'} · ${c.publie ? 'publié' : 'brouillon'}`)
    info.className = 'muted'
    const edit = text(document.createElement('button'), 'Modifier')
    edit.className = 'button secondary'
    edit.type = 'button'
    edit.onclick = () => {
      const titre = prompt('Titre du cours :', c.titre)
      if (!titre) return
      const ordre = prompt('Ordre dans le chapitre :', String(c.ordre ?? 0))
      run(() => adminFetch(`/admin/cours/${c.id}`, { method: 'PATCH', body: { titre, ordre: Number(ordre) || 0 } }))
    }
    const toggle = text(document.createElement('button'), c.publie ? 'Dépublier' : 'Publier')
    toggle.className = 'button button-outline'
    toggle.type = 'button'
    toggle.disabled = !c.has_pdf && !c.publie
    toggle.title = toggle.disabled ? 'Ajoute d’abord le PDF du cours' : ''
    toggle.onclick = () => run(() => adminFetch(`/admin/cours/${c.id}`, { method: 'PATCH', body: { publie: !c.publie } }), c.publie ? 'Cours dépublié.' : 'Cours publié.')
    const upload = document.createElement('input')
    upload.type = 'file'
    upload.accept = 'application/pdf'
    upload.onchange = async () => {
      const fd = new FormData()
      fd.append('pdf', upload.files[0])
      await run(() => adminFetch(`/admin/cours/${c.id}/pdf`, { method: 'POST', body: fd }))
    }
    const del = text(document.createElement('button'), 'Supprimer')
    del.className = 'button secondary'
    del.type = 'button'
    del.onclick = async () => {
      if (confirm(`Supprimer « ${c.titre} » et son PDF ?`)) await run(() => adminFetch(`/admin/cours/${c.id}`, { method: 'DELETE' }))
    }
    row.append(title, info, edit, toggle, upload, del)
    list.append(row)
  }
}

async function loadEpreuves() {
  const { epreuves } = await adminFetch('/admin/epreuves')
  const list = $('liste-epreuves')
  list.innerHTML = ''
  for (const e of epreuves) {
    const row = document.createElement('div')
    row.className = 'row'
    row.style.borderTop = '1px solid var(--line)'
    row.style.padding = '0.6rem 0'
    const info = text(document.createElement('span'), `${e.titre} · ${e.questions} questions · ${e.duree_min} min · ${e.publiee ? 'publiée' : 'masquée'}`)
    const toggle = text(document.createElement('button'), e.publiee ? 'Masquer' : 'Publier')
    toggle.className = 'button button-outline'
    toggle.type = 'button'
    toggle.onclick = () => run(() => adminFetch(`/admin/epreuves/${e.slug}`, { method: 'PATCH', body: { publiee: !e.publiee } }), e.publiee ? 'Épreuve masquée.' : 'Épreuve publiée.')
    const del = text(document.createElement('button'), 'Supprimer')
    del.className = 'button secondary'
    del.type = 'button'
    del.onclick = () => {
      if (confirm(`Supprimer « ${e.titre} » ? (impossible si des élèves l'ont déjà soumise)`)) run(() => adminFetch(`/admin/epreuves/${e.slug}`, { method: 'DELETE' }))
    }
    row.append(info, toggle, del)
    list.append(row)
  }
}


async function loadDepots() {
  const { depots } = await adminFetch('/admin/depots')
  const box = $('liste-depots')
  box.innerHTML = ''
  if (!depots.length) box.append(text(document.createElement('p'), 'Aucun dépôt.'))
  for (const d of depots) {
    const row = document.createElement('div')
    row.className = 'row'
    row.style.borderTop = '1px solid var(--line)'
    row.style.padding = '0.6rem 0'
    const info = text(document.createElement('span'), `${d.titre} · ${d.niveau} · ${d.matiere}${d.annee ? ` · ${d.annee}` : ''} · par ${d.auteur_nom} · ${d.statut}${d.motif ? ` · motif : ${d.motif}` : ''}`)
    const voir = text(document.createElement('a'), 'Voir le PDF')
    voir.href = `/api/banque/depots/${encodeURIComponent(d.id)}/fichier`
    voir.target = '_blank'
    voir.rel = 'noopener'
    const valider = text(document.createElement('button'), 'Valider')
    valider.className = 'button button-outline'
    valider.type = 'button'
    valider.onclick = () => run(() => adminFetch(`/admin/depots/${d.id}`, { method: 'PATCH', body: { statut: 'approuve' } }), 'Épreuve publiée dans la banque.')
    const refuser = text(document.createElement('button'), 'Refuser')
    refuser.className = 'button secondary'
    refuser.type = 'button'
    refuser.onclick = () => {
      const motif = prompt('Motif du refus (visible par l’élève) :')
      if (motif) run(() => adminFetch(`/admin/depots/${d.id}`, { method: 'PATCH', body: { statut: 'refuse', motif } }), 'Dépôt refusé.')
    }
    const supprimer = text(document.createElement('button'), 'Supprimer')
    supprimer.className = 'button secondary'
    supprimer.type = 'button'
    supprimer.onclick = () => {
      if (confirm(`Supprimer définitivement « ${d.titre} » et son PDF ?`)) run(() => adminFetch(`/admin/depots/${d.id}`, { method: 'DELETE' }), 'Dépôt supprimé.')
    }
    row.append(info, voir, valider, refuser, supprimer)
    box.append(row)
  }
}

async function loadComptes() {
  const { comptes } = await adminFetch('/admin/comptes')
  const box = $('liste-comptes')
  box.innerHTML = ''
  for (const c of comptes) {
    const row = document.createElement('div')
    row.className = 'row'
    row.style.borderTop = '1px solid var(--line)'
    row.style.padding = '0.6rem 0'
    const info = text(document.createElement('span'), `${c.name} · ${c.email} · ${c.role}${c.bloque ? ' · BLOQUÉ' : ''}`)
    row.append(info)
    if (c.role !== 'admin') {
      const btn = text(document.createElement('button'), c.bloque ? 'Débloquer' : 'Bloquer')
      btn.className = 'button button-outline'
      btn.type = 'button'
      btn.onclick = () => run(() => adminFetch(`/admin/comptes/${c.id}`, { method: 'PATCH', body: { bloque: !c.bloque } }), c.bloque ? 'Compte débloqué.' : 'Compte bloqué.')
      row.append(btn)
    }
    box.append(row)
  }
}

function notify(texte, ok = true) {
  let zone = document.getElementById('notice')
  if (!zone) {
    zone = document.createElement('div')
    zone.id = 'notice'
    zone.setAttribute('role', 'status')
    zone.className = 'admin-notice'
    document.body.append(zone)
  }
  zone.classList.toggle('error', !ok)
  zone.textContent = texte
  clearTimeout(zone._t)
  zone._t = setTimeout(() => zone.remove(), 3500)
}

async function run(action, succes) {
  try {
    await action()
    await Promise.all([loadStats(), loadCours(), loadEpreuves(), loadDepots(), loadComptes()])
    if (succes) notify(succes, true)
  } catch (e) {
    notify(e.message || 'Une erreur est survenue.', false)
  }
}

document.querySelectorAll('.tab').forEach((tab) => {
  tab.onclick = () => {
    document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t === tab))
    for (const name of ['cours', 'epreuves', 'depots', 'comptes']) $(`tab-${name}`).hidden = tab.dataset.tab !== name
  }
})

$('form-cours').onsubmit = async (event) => {
  event.preventDefault()
  $('cours-error').textContent = ''
  try {
    await adminFetch('/admin/cours', { method: 'POST', body: new FormData(event.target) })
    event.target.reset()
    await run(async () => {})
  } catch (e) {
    $('cours-error').textContent = e.message
  }
}

// Constructeur d'épreuves : QCM, réponse courte, vrai ou faux.
const builder = $('questions-builder')
let compteur = 0

function ajouterQuestion(type) {
  const id = ++compteur
  const bloc = document.createElement('fieldset')
  bloc.className = 'card'
  bloc.dataset.type = type
  bloc.style.margin = '0.6rem 0'
  const legende = document.createElement('legend')
  legende.textContent = { qcm: 'QCM', court: 'Réponse courte', vrai_faux: 'Vrai ou faux' }[type]
  const enonce = Object.assign(document.createElement('textarea'), { className: 'text-input', rows: 2, placeholder: 'Énoncé de la question', required: true })
  enonce.name = `enonce-${id}`
  enonce.setAttribute('aria-label', 'Énoncé')
  const points = Object.assign(document.createElement('input'), { className: 'text-input', type: 'number', min: 1, max: 10, value: 2 })
  points.name = `points-${id}`
  points.setAttribute('aria-label', 'Points')
  bloc.append(legende, enonce, Object.assign(document.createElement('label'), { textContent: 'Points ' }), points)
  if (type === 'qcm') {
    const choix = []
    const liste = document.createElement('div')
    for (let k = 0; k < 4; k++) {
      const ligne = document.createElement('div')
      ligne.className = 'row'
      const radio = Object.assign(document.createElement('input'), { type: 'radio', name: `bonne-${id}`, value: k, checked: k === 0 })
      const texte = Object.assign(document.createElement('input'), { className: 'text-input', placeholder: `Choix ${k + 1}` })
      texte.setAttribute('aria-label', `Choix ${k + 1}`)
      choix.push(texte)
      ligne.append(radio, texte)
      liste.append(ligne)
    }
    bloc.dataset.choix = id
    bloc._choix = choix
    bloc.append(liste, Object.assign(document.createElement('small'), { className: 'muted', textContent: 'Coche la bonne réponse. Les choix vides sont ignorés.' }))
  }
  if (type === 'court') {
    const rep = Object.assign(document.createElement('input'), { className: 'text-input', placeholder: 'Réponse attendue (ex. 5 ou 5/6)' })
    rep.name = `solution-${id}`
    bloc.append(rep)
  }
  if (type === 'vrai_faux') {
    const sel = Object.assign(document.createElement('select'), { className: 'text-input' })
    sel.name = `solution-${id}`
    sel.append(new Option('Vrai', 'vrai'), new Option('Faux', 'faux'))
    bloc.append(sel)
  }
  const retirer = Object.assign(document.createElement('button'), { type: 'button', className: 'button secondary', textContent: 'Retirer' })
  retirer.onclick = () => bloc.remove()
  bloc.append(retirer)
  builder.append(bloc)
}

$('add-qcm').onclick = () => ajouterQuestion('qcm')
$('add-court').onclick = () => ajouterQuestion('court')
$('add-vrai-faux').onclick = () => ajouterQuestion('vrai_faux')

function lireEpreuve(form) {
  const f = new FormData(form)
  const titre = String(f.get('titre') ?? '').trim()
  const slug = titre.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) + '-' + Date.now().toString(36).slice(-4)
  const questions = [...builder.children].map((bloc, i) => {
    const id = bloc.querySelector('textarea')?.name.split('-')[1]
    const enonceTxt = bloc.querySelector('textarea').value.trim()
    const pts = Number(bloc.querySelector('input[type=number]').value)
    if (bloc.dataset.type === 'qcm') {
      const choix = [...bloc.querySelectorAll('input[type=text], input.text-input:not([type=number])')].map((i2) => i2.value.trim()).filter(Boolean)
      const bonneIndex = [...bloc.querySelectorAll('input[type=radio]')].findIndex((r) => r.checked)
      const bonneTexte = bloc.querySelectorAll('input[type=radio]')[bonneIndex]?.nextElementSibling?.value?.trim()
      return { id: `q${i + 1}-${slug}`.slice(0, 40), enonce: enonceTxt, type: 'qcm', choix, solution: String(choix.indexOf(bonneTexte)), points: pts }
    }
    const solution = bloc.querySelector(`[name="solution-${id}"]`)?.value ?? ''
    return { id: `q${i + 1}-${slug}`.slice(0, 40), enonce: enonceTxt, type: bloc.dataset.type === 'vrai_faux' ? 'vrai_faux' : 'court', solution, points: pts }
  })
  return { slug, titre, duree_min: Number(f.get('duree_min')), niveau: f.get('niveau'), matiere: f.get('matiere'), annee: Number(f.get('annee')) || null, publiee: f.get('publiee') === 'on', questions }
}

$('form-epreuve').onsubmit = async (event) => {
  event.preventDefault()
  $('epreuve-error').textContent = ''
  if (!builder.children.length) {
    $('epreuve-error').textContent = 'Ajoute au moins une question.'
    return
  }
  try {
    await adminFetch('/admin/epreuves', { method: 'POST', body: lireEpreuve(event.target) })
    event.target.reset()
    builder.innerHTML = ''
    await run(async () => {}, 'Épreuve créée.')
  } catch (e) {
    $('epreuve-error').textContent = e.message
  }
}

const user = await currentUser()
if (user?.role === 'admin' && user.gateOk) {
  $('panel').hidden = false
  await run(async () => {})
} else {
  $('denied').hidden = false
  $('denied').innerHTML = user?.role === 'admin' ? 'Entre ton code d’accès pour ouvrir le tableau de bord. <button type="button" class="button button-dark" id="ouvrir-code">Entrer le code</button>' : 'Accès réservé à l’administrateur. <a href="/">Retour au site</a>'
  const ouvrir = document.getElementById('ouvrir-code')
  if (ouvrir) { const { ouvrirEspaceAdmin } = await import('./admin-gate.js'); ouvrir.onclick = () => ouvrirEspaceAdmin() }
}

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
    toggle.onclick = async () => { await run(() => adminFetch(`/admin/cours/${c.id}`, { method: 'PATCH', body: { publie: !c.publie } })); }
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
    toggle.onclick = async () => { await run(() => adminFetch(`/admin/epreuves/${e.slug}`, { method: 'PATCH', body: { publiee: !e.publiee } })); }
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
    valider.onclick = () => run(() => adminFetch(`/admin/depots/${d.id}`, { method: 'PATCH', body: { statut: 'approuve' } }))
    const refuser = text(document.createElement('button'), 'Refuser')
    refuser.className = 'button secondary'
    refuser.type = 'button'
    refuser.onclick = () => {
      const motif = prompt('Motif du refus (visible par l’élève) :')
      if (motif) run(() => adminFetch(`/admin/depots/${d.id}`, { method: 'PATCH', body: { statut: 'refuse', motif } }))
    }
    const supprimer = text(document.createElement('button'), 'Supprimer')
    supprimer.className = 'button secondary'
    supprimer.type = 'button'
    supprimer.onclick = () => {
      if (confirm(`Supprimer définitivement « ${d.titre} » et son PDF ?`)) run(() => adminFetch(`/admin/depots/${d.id}`, { method: 'DELETE' }))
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
      btn.onclick = () => run(() => adminFetch(`/admin/comptes/${c.id}`, { method: 'PATCH', body: { bloque: !c.bloque } }))
      row.append(btn)
    }
    box.append(row)
  }
}

async function run(action) {
  try {
    await action()
    await Promise.all([loadStats(), loadCours(), loadEpreuves(), loadDepots(), loadComptes()])
  } catch (e) {
    alert(e.message)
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

$('save-epreuve').onclick = async () => {
  $('epreuve-error').textContent = ''
  try {
    const body = JSON.parse($('epreuve-json').value)
    await adminFetch('/admin/epreuves', { method: 'POST', body })
    $('epreuve-json').value = ''
    await run(async () => {})
  } catch (e) {
    $('epreuve-error').textContent = e instanceof SyntaxError ? 'JSON invalide.' : e.message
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

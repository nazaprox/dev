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
    row.append(title, info, toggle, upload, del)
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
    row.append(info, toggle)
    list.append(row)
  }
}

async function run(action) {
  try {
    await action()
    await Promise.all([loadStats(), loadCours(), loadEpreuves()])
  } catch (e) {
    alert(e.message)
  }
}

document.querySelectorAll('.tab').forEach((tab) => {
  tab.onclick = () => {
    document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t === tab))
    $('tab-cours').hidden = tab.dataset.tab !== 'cours'
    $('tab-epreuves').hidden = tab.dataset.tab !== 'epreuves'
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
if (user?.role === 'admin') {
  $('panel').hidden = false
  await run(async () => {})
} else {
  $('denied').hidden = false
}

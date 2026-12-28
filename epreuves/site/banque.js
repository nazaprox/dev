import { api, currentUser } from './app.js'
import { renderProgressive, showSkeleton } from './progressive.js'

const $ = (id) => document.getElementById(id)
const statutLabel = { en_attente: 'En attente de validation', approuve: 'Publiée', refuse: 'Refusée' }

async function loadListe() {
  const liste = $('liste')
  showSkeleton(liste)
  const { depots } = await api('/banque/depots?niveau=seconde&matiere=mathematiques')
  $('status').textContent = depots.length ? '' : 'Aucune épreuve publiée pour le moment.'
  renderProgressive(liste, depots, renderDepot)
}

function renderDepot(d) {
    const a = document.createElement('a')
    a.className = 'exam-card'
    a.href = `/depot.html?id=${encodeURIComponent(d.id)}`
    const tag = document.createElement('span')
    tag.className = 'tag'
    tag.textContent = `Seconde${d.annee ? ` · ${d.annee}` : ''}`
    const h = document.createElement('h3')
    h.textContent = d.titre
    const p = document.createElement('p')
    p.textContent = `Partagée par ${d.auteur_nom}`
    a.append(tag, h, p)
    return a
}

async function loadMes(user) {
  const { depots } = await api('/banque/mes-depots')
  $('mes').hidden = false
  const box = $('mes-liste')
  box.innerHTML = ''
  if (!depots.length) box.textContent = 'Tu n’as encore rien partagé.'
  for (const d of depots) {
    const row = document.createElement('div')
    row.className = 'row'
    row.style.borderTop = '1px solid var(--line)'
    row.style.padding = '0.6rem 0'
    const info = document.createElement('span')
    info.textContent = `${d.titre} · ${statutLabel[d.statut]}${d.motif ? ` · motif : ${d.motif}` : ''}`
    const del = document.createElement('button')
    del.className = 'button secondary'
    del.type = 'button'
    del.textContent = 'Retirer'
    del.onclick = async () => {
      if (!confirm('Retirer cette épreuve ?')) return
      await fetch(`/api/banque/depots/${encodeURIComponent(d.id)}`, { method: 'DELETE', credentials: 'same-origin' })
      loadMes(user)
      loadListe()
    }
    row.append(info, del)
    box.append(row)
  }
}

$('form-depot').onsubmit = async (event) => {
  event.preventDefault()
  $('depot-error').textContent = ''
  const res = await fetch('/api/banque/depots', { method: 'POST', body: new FormData(event.target), credentials: 'same-origin' })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    $('depot-error').textContent = (data.errors ?? [data.error]).filter(Boolean).join(' ')
    return
  }
  event.target.reset()
  $('status').textContent = 'Merci ! Ton épreuve sera publiée après validation.'
  loadMes(await currentUser())
}

const user = await currentUser()
const session = $('session')
if (user) {
  session.textContent = `${user.name} · `
  $('depot').hidden = false
  await loadMes(user)
} else {
  const link = document.createElement('a')
  link.href = '/'
  link.className = 'button button-outline'
  link.textContent = 'Se connecter'
  session.append(link)
}
await loadListe()

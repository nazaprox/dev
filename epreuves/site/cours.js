import { api } from './app.js'
import { renderProgressive, showSkeleton } from './progressive.js'

const $ = (id) => document.getElementById(id)
const id = new URL(location.href).searchParams.get('id')

async function showList() {
  $('titre').textContent = 'Cours'
  $('liste').hidden = false
  showSkeleton($('liste'))
  const { cours } = await api('/cours?niveau=seconde&matiere=mathematiques')
  $('status').textContent = cours.length ? '' : 'Aucun cours publié pour le moment.'
  renderProgressive($('liste'), cours, renderCours)
}

function renderCours(c) {
  const a = document.createElement('a')
  a.className = 'exam-card'
  a.href = `/cours.html?id=${encodeURIComponent(c.id)}`
  const tag = document.createElement('span')
  tag.className = 'tag'
  tag.textContent = c.chapitre ? `Chapitre ${c.chapitre}` : 'Cours'
  const h = document.createElement('h3')
  h.textContent = c.titre
  a.append(tag, h)
  return a
}

async function showCours() {
  const { cours } = await api(`/cours/${encodeURIComponent(id)}`)
  $('titre').textContent = cours.titre
  document.title = `${cours.titre} · Cours de Seconde · Pixam`
  $('status').textContent = `Seconde · mathématiques${cours.chapitre ? ` · chapitre ${cours.chapitre}` : ''}`
  $('viewer').hidden = false
  const url = `/api/cours/${encodeURIComponent(id)}/fichier`
  $('download').href = url
  // Le PDF ne se charge qu'à la demande : la page s'affiche tout de suite.
  $('show').onclick = () => {
    $('pdf').src = url
    $('pdf').hidden = false
    $('show').hidden = true
  }
}

if (id) {
  showCours().catch((e) => { $('status').textContent = e.message || 'Cours introuvable.' })
} else {
  showList().catch((e) => { $('status').textContent = e.message })
}

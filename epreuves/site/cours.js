import { api } from './app.js'

const $ = (id) => document.getElementById(id)
const params = new URL(location.href).searchParams
const id = params.get('id')

async function showList() {
  $('titre').textContent = 'Cours disponibles'
  const { cours } = await api('/cours?niveau=seconde&matiere=mathematiques')
  $('liste').hidden = false
  $('status').textContent = cours.length ? '' : 'Aucun cours publié pour le moment.'
  $('liste').innerHTML = ''
  let chapter = null
  for (const c of cours) {
    if (c.chapitre !== chapter) {
      chapter = c.chapitre
      const h = document.createElement('h3')
      h.textContent = chapter ? `Chapitre ${chapter}` : 'Autres cours'
      h.style.margin = '0.8rem 0 0.2rem'
      $('liste').append(h)
    }
    const a = document.createElement('a')
    a.className = 'exam-card'
    a.href = `/cours.html?id=${encodeURIComponent(c.id)}`
    a.textContent = c.titre
    a.style.display = 'block'
    a.style.margin = '0.4rem 0'
    $('liste').append(a)
  }
}

function showCours(cours) {
  $('titre').textContent = cours.titre
  $('viewer').hidden = false
  $('pdf').src = `/api/cours/${encodeURIComponent(cours.id)}/fichier`
  $('download').href = `/api/cours/${encodeURIComponent(cours.id)}/fichier`
}

if (id) {
  $('status').textContent = 'Chargement du cours…'
  fetch(`/api/cours/${encodeURIComponent(id)}/fichier`, { method: 'HEAD' })
    .then((r) => {
      if (!r.ok) throw new Error('Ce cours n’est pas disponible.')
      $('status').textContent = ''
      showCours({ id, titre: 'Cours' })
      return api('/cours?niveau=seconde&matiere=mathematiques').then(({ cours }) => {
        const found = cours.find((c) => c.id === id)
        if (found) $('titre').textContent = found.titre
      })
    })
    .catch((e) => {
      $('status').textContent = e.message
    })
} else {
  showList().catch((e) => {
    $('status').textContent = e.message
  })
}

import { api } from './app.js'
import { setPageMeta } from './seo.js'

const $ = (id) => document.getElementById(id)
const id = new URL(location.href).searchParams.get('id')

async function init() {
  if (!id) {
    $('status').textContent = 'Épreuve non précisée.'
    return
  }
  const { depot } = await api(`/banque/depots/${encodeURIComponent(id)}`)
  $('titre').textContent = depot.titre
  setPageMeta({ title: `${depot.titre} · Banque d’épreuves · Pixam`, description: `Épreuve de mathématiques de Seconde (${depot.annee ?? 'année non précisée'}), partagée par la communauté et validée avant publication.`, path: `/depot.html?id=${encodeURIComponent(id)}` })
  $('infos').textContent = `Seconde${depot.annee ? ` · ${depot.annee}` : ''} · partagée par ${depot.auteur_nom}`
  const url = `/api/banque/depots/${encodeURIComponent(id)}/fichier`
  $('download').href = url
  $('viewer').hidden = false
  // Le PDF ne se charge qu'à la demande : la page s'affiche tout de suite.
  $('show').onclick = () => {
    $('pdf').src = url
    $('pdf').hidden = false
    $('show').hidden = true
  }
}

init().catch((e) => {
  $('status').textContent = e.message || 'Épreuve introuvable.'
})

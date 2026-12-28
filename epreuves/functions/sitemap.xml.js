// Le sitemap est généré par l'API (contenu publié à jour).
const API_ORIGIN = 'https://epreuves-maths-seconde.ouroladjoziyad-dev.workers.dev'

export async function onRequest() {
  return fetch(`${API_ORIGIN}/sitemap.xml`, { headers: { accept: 'application/xml' } })
}

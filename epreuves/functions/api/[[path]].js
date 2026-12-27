// Relais : le navigateur appelle /api sur le même site (cookies de session valides),
// et ce relais transmet la requête au Worker de l'API.
const API_ORIGIN = 'https://epreuves-maths-seconde.ouroladjoziyad-dev.workers.dev'

export async function onRequest(context) {
  const incoming = new URL(context.request.url)
  const target = API_ORIGIN + incoming.pathname + incoming.search
  return fetch(new Request(target, context.request))
}

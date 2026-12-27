// Fonctions communes : appels à l'API, affichage des erreurs.
export async function api(path, options = {}) {
  const res = await fetch(`/api${path}`, {
    method: options.method ?? 'GET',
    headers: options.body ? { 'content-type': 'application/json' } : {},
    body: options.body ? JSON.stringify(options.body) : undefined,
    credentials: 'same-origin',
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw Object.assign(new Error(data.error ?? 'Erreur'), { status: res.status })
  return data
}

export function formatTime(ms) {
  const total = Math.max(0, Math.floor(ms / 1000))
  const m = String(Math.floor(total / 60)).padStart(2, '0')
  const s = String(total % 60).padStart(2, '0')
  return `${m}:${s}`
}

export async function currentUser() {
  try {
    return await api('/me')
  } catch {
    return null
  }
}

export async function logout() {
  await api('/logout', { method: 'POST' })
}

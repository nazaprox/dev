import { api, currentUser, logout } from './app.js'

const auth = document.getElementById('auth')
const form = document.getElementById('form')
const submit = document.getElementById('submit')
const error = document.getElementById('auth-error')
const nameField = document.getElementById('name-field')
const session = document.getElementById('session')
let mode = 'login'

function setMode(next) {
  mode = next
  nameField.hidden = mode === 'login'
  submit.textContent = mode === 'login' ? 'Se connecter' : 'Créer mon compte'
  error.textContent = ''
}

document.getElementById('tab-login').onclick = () => setMode('login')
document.getElementById('tab-register').onclick = () => setMode('register')

form.onsubmit = async (event) => {
  event.preventDefault()
  error.textContent = ''
  const data = Object.fromEntries(new FormData(form))
  try {
    await api(mode === 'login' ? '/login' : '/register', { method: 'POST', body: data })
    location.reload()
  } catch (e) {
    error.textContent = e.message
  }
}

async function renderList() {
  const { epreuves } = await api('/epreuves?niveau=seconde&matiere=mathematiques')
  const list = document.getElementById('list')
  document.getElementById('loading').remove()
  list.innerHTML = ''
  for (const e of epreuves) {
    const li = document.createElement('li')
    li.style.margin = '0.5rem 0'
    const a = document.createElement('a')
    a.href = `/epreuve.html?slug=${encodeURIComponent(e.slug)}`
    a.textContent = e.titre
    a.style.color = 'var(--accent)'
    const meta = document.createElement('div')
    meta.className = 'muted'
    meta.textContent = `${e.duree_min} minutes · ${e.annee ?? ''}`
    li.append(a, meta)
    list.append(li)
  }
}

const user = await currentUser()
if (user) {
  session.innerHTML = ''
  const who = document.createElement('span')
  who.textContent = `${user.name} · `
  const out = document.createElement('button')
  out.className = 'secondary'
  out.textContent = 'Déconnexion'
  out.onclick = async () => { await logout(); location.reload() }
  session.append(who, out)
} else {
  auth.hidden = false
  const link = document.createElement('button')
  link.className = 'secondary'
  link.textContent = 'Se connecter'
  link.onclick = () => auth.scrollIntoView({ behavior: 'smooth' })
  session.append(link)
}

setMode('login')
await renderList()

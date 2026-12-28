import { renderProgressive, showSkeleton } from './progressive.js'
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
  const list = document.getElementById('list')
  showSkeleton(list)
  const niveau = document.getElementById('filtre-niveau')?.value ?? 'seconde'
  const matiere = document.getElementById('filtre-matiere')?.value ?? 'mathematiques'
  const { epreuves } = await api(`/epreuves?niveau=${encodeURIComponent(niveau)}&matiere=${encodeURIComponent(matiere)}`)
  document.getElementById('loading').remove()
  renderProgressive(list, epreuves, (e) => {
    const card = document.createElement('a')
    card.className = 'exam-card'
    card.href = `/epreuve.html?slug=${encodeURIComponent(e.slug)}`
    const tag = document.createElement('span')
    tag.className = 'tag'
    tag.textContent = `Seconde · ${e.annee ?? ''}`
    const title = document.createElement('h3')
    title.textContent = e.titre
    const meta = document.createElement('p')
    meta.textContent = `${e.duree_min} minutes · chronométré`
    card.append(tag, title, meta)
    return card
  })
}

document.getElementById('filtre-niveau')?.addEventListener('change', () => { document.getElementById('list').innerHTML = ''; renderList() })
document.getElementById('filtre-matiere')?.addEventListener('change', () => { document.getElementById('list').innerHTML = ''; renderList() })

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

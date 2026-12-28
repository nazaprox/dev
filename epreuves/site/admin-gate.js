// Fenêtre d'accès à l'espace administrateur : demande le code (ou le crée, la première fois).
import { api, currentUser } from './app.js'

function fermer(dialog) {
  dialog.remove()
}

function construire(contenu) {
  const dialog = document.createElement('div')
  dialog.className = 'modal-backdrop'
  dialog.setAttribute('role', 'dialog')
  dialog.setAttribute('aria-modal', 'true')
  dialog.setAttribute('aria-label', 'Espace administrateur')
  const box = document.createElement('div')
  box.className = 'modal card'
  box.append(...contenu)
  dialog.append(box)
  dialog.addEventListener('click', (e) => { if (e.target === dialog) fermer(dialog) })
  document.body.append(dialog)
  return dialog
}

function message(texte) {
  const p = document.createElement('p')
  p.className = 'muted'
  p.textContent = texte
  return p
}

export async function ouvrirEspaceAdmin() {
  const user = await currentUser()
  if (!user) {
    const dialog = construire([
      Object.assign(document.createElement('h2'), { textContent: 'Connexion requise' }),
      message('Connecte-toi à ton compte avant d’accéder à l’espace administrateur.'),
      Object.assign(document.createElement('a'), { className: 'button button-dark', href: '/#auth', textContent: 'Se connecter', onclick: () => fermer(dialog) }),
    ])
    return
  }
  if (user.role !== 'admin') {
    construire([
      Object.assign(document.createElement('h2'), { textContent: 'Accès réservé' }),
      message('Cet espace est réservé à l’administrateur du site.'),
    ])
    return
  }
  if (user.gateOk) {
    location.href = '/admin.html'
    return
  }
  const etat = await api('/admin/acces')
  const premiereFois = !etat.codeConfigure
  const titre = Object.assign(document.createElement('h2'), { textContent: premiereFois ? 'Crée ton code d’accès' : 'Code d’accès' })
  const info = message(premiereFois
    ? 'Première utilisation : choisis un code d’au moins 8 caractères. Il te sera demandé à chaque ouverture de l’espace administrateur.'
    : 'Entre ton code d’accès administrateur pour ouvrir le tableau de bord.')
  const input = Object.assign(document.createElement('input'), { type: 'password', className: 'text-input', autocomplete: 'current-password', minLength: 8, required: true, placeholder: premiereFois ? 'Nouveau code (8 caractères minimum)' : 'Code d’accès' })
  input.setAttribute('aria-label', 'Code d’accès administrateur')
  const erreur = Object.assign(document.createElement('p'), { className: 'error', role: 'alert' })
  const valider = Object.assign(document.createElement('button'), { type: 'submit', className: 'button button-dark', textContent: premiereFois ? 'Créer le code et entrer' : 'Entrer' })
  const annuler = Object.assign(document.createElement('button'), { type: 'button', className: 'button secondary', textContent: 'Annuler' })
  const form = Object.assign(document.createElement('form'), { className: 'card' })
  form.append(input, valider, annuler, erreur)
  const dialog = construire([titre, info, form])
  annuler.onclick = () => fermer(dialog)
  input.focus()
  form.onsubmit = async (event) => {
    event.preventDefault()
    erreur.textContent = ''
    try {
      await api('/admin/acces', { method: 'POST', body: { code: input.value } })
      location.href = '/admin.html'
    } catch (e) {
      erreur.textContent = e.message
    }
  }
}

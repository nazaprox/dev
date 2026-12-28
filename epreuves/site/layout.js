// Affiche le lien d'administration uniquement pour un compte administrateur.
import { currentUser } from './app.js'

const link = document.getElementById('nav-admin')
if (link) {
  currentUser().then((user) => {
    if (user?.role === 'admin') link.hidden = false
  })
}

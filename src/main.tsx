import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'

// Rechargement après une mise à jour seulement : à la première visite, le service worker prend
// le contrôle sans qu'il y ait de version précédente, et la partie en cours ne doit pas être interrompue.
if ('serviceWorker' in navigator) {
  const hadPreviousVersion = navigator.serviceWorker.controller !== null
  let reloaded = false
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadPreviousVersion || reloaded) return
    reloaded = true
    window.location.reload()
  })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Bouton « Espace admin » visible par tous les visiteurs, sur chaque page du site.
import { ouvrirEspaceAdmin } from './admin-gate.js'

const bouton = document.getElementById('btn-admin')
if (bouton) bouton.addEventListener('click', () => ouvrirEspaceAdmin())

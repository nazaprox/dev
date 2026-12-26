// Tant que PAYMENT_ENABLED est false, aucun achat n'est possible.
// Passe-le à true uniquement après avoir branché le prestataire et le serveur de vérification.
export const PAYMENT_ENABLED = false

export interface Pass {
  id: string
  label: string
  days: number
  priceFcfa: number
}

// Prix indicatifs à valider avant l'activation.
export const PASSES: Pass[] = [
  { id: '24h', label: 'Pass 24 heures', days: 1, priceFcfa: 300 },
  { id: '7j', label: 'Pass 7 jours', days: 7, priceFcfa: 1000 },
  { id: '30j', label: 'Pass 30 jours', days: 30, priceFcfa: 2500 },
]

export const SUPPORT_FCFA = 500

export interface Contest {
  id: string
  title: string
  gameSlug: string
  start: string
  end: string
  reward: string
  rules: string[]
}

// Les concours sont déclarés ici. Les récompenses ne sont jamais en argent.
export const CONTESTS: Contest[] = [
  {
    id: 'vitesse-janvier-2027',
    title: 'Concours de vitesse de clic',
    gameSlug: 'vitesse-clic',
    start: '2027-01-01T00:00:00',
    end: '2027-01-31T23:59:59',
    reward: 'Badge virtuel « Éclair » à débloquer (9 clics/s ou plus). Récompense entièrement virtuelle.',
    rules: [
      'Un score compte seulement s’il est réalisé sur la durée de 10 secondes.',
      'Un seul compte par personne, un seul appareil par participant.',
      'L’utilisation d’autoclickers ou de scripts entraîne l’exclusion du concours.',
      'Le classement officiel sera publié après vérification du score.',
    ],
  },
]

export type ContestStatus = 'à venir' | 'en cours' | 'terminé'

export function contestStatus(c: Contest, now: Date = new Date()): ContestStatus {
  if (now < new Date(c.start)) return 'à venir'
  if (now > new Date(c.end)) return 'terminé'
  return 'en cours'
}

export const BADGE_TARGET_CPS = 9

export function badgeUnlocked(bestCps: number): boolean {
  return bestCps >= BADGE_TARGET_CPS
}

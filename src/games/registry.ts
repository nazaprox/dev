export interface GameInfo {
  slug: string
  name: string
  description: string
}

export const games: GameInfo[] = [
  {
    slug: 'rubik-3x3',
    name: 'Rubik’s Cube 3x3',
    description: 'Mélange, manipule et résous le cube classique.',
  },
  {
    slug: 'taquin',
    name: 'Taquin',
    description: 'Grilles de 3x3 à 7x7 : remets les tuiles colorées dans l’ordre.',
  },
  {
    slug: '2048',
    name: '2048',
    description: 'Glisse les tuiles pour fusionner les nombres identiques jusqu’à 2048.',
  },
  {
    slug: 'anagramme',
    name: 'Anagrammes',
    description: 'Remets les lettres dans l’ordre pour retrouver le mot caché.',
  },
]

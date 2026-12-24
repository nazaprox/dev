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
    name: 'Taquin 4x4',
    description: 'Remets les tuiles colorées dans l’ordre en les glissant vers la case vide.',
  },
]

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
]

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
  {
    slug: 'pong',
    name: 'Pong',
    description: 'Renvoie la balle contre l’ordinateur, premier à 5 points.',
  },
  {
    slug: 'clicker',
    name: 'Clicker',
    description: 'Clique, achète des générateurs et laisse les pièces tomber toute seule.',
  },
  {
    slug: 'vitesse-clic',
    name: 'Vitesse de clic',
    description: 'Combien de clics par seconde peux-tu faire en 5 ou 10 secondes ?',
  },
  {
    slug: 'cyber-ferme',
    name: 'Cyber-Ferme d’IA',
    description: 'Du vieux PC au data center : clique, surveille la température et réentraîne tes modèles.',
  },
  {
    slug: 'memory',
    name: 'Memory',
    description: 'Retourne deux cartes pour trouver les paires, en 4×4 ou 6×6.',
  },
  {
    slug: 'mastermind',
    name: 'Mastermind',
    description: 'Trouve la combinaison secrète de 4 couleurs en 10 essais.',
  },
  {
    slug: 'simon',
    name: 'Simon',
    description: 'Répète la séquence de couleurs qui s’allonge à chaque tour.',
  },
  {
    slug: 'sudoku',
    name: 'Sudoku',
    description: 'Grilles 9×9 en trois niveaux, avec mode notes et vérification.',
  },
]

import { Link } from 'react-router'
import type { GameInfo } from '../games/registry'

interface GameCardProps {
  game: GameInfo
}

export default function GameCard({ game }: GameCardProps) {
  return (
    <Link
      to={`/jeux/${game.slug}`}
      className="block rounded-xl border border-slate-800 bg-slate-800/50 p-5 transition hover:border-slate-600 active:scale-[0.99]"
    >
      <h2 className="text-lg font-semibold">{game.name}</h2>
      <p className="mt-1 text-sm text-slate-400">{game.description}</p>
    </Link>
  )
}

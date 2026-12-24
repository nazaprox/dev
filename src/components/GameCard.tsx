import { Link } from 'react-router'
import type { GameInfo } from '../games/registry'

interface GameCardProps {
  game: GameInfo
}

export default function GameCard({ game }: GameCardProps) {
  return (
    <Link
      to={`/jeux/${game.slug}`}
      className="group block rounded-2xl border border-slate-800 bg-slate-800/40 p-5 transition hover:-translate-y-0.5 hover:border-slate-600 hover:bg-slate-800/70 hover:shadow-xl active:scale-[0.99]"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-lg font-semibold">{game.name}</h2>
        <span className="text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-white">→</span>
      </div>
      <p className="mt-1 text-sm text-slate-400">{game.description}</p>
    </Link>
  )
}

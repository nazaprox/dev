import AdSlot from '../components/AdSlot'
import GameCard from '../components/GameCard'
import { games } from '../games/registry'

export default function GamesPage() {
  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold tracking-tight">Jeux</h1>
      <div className="grid gap-3 sm:grid-cols-2">
        {games.map((game) => (
          <GameCard key={game.slug} game={game} />
        ))}
      </div>
      <AdSlot />
    </section>
  )
}

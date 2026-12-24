import { Link } from 'react-router'
import GameCard from '../components/GameCard'
import { games } from '../games/registry'

const features = [
  { title: 'Gratuit', text: 'Tous les jeux sont accessibles sans inscription.' },
  { title: 'Hors ligne', text: 'Une fois chargé, le site fonctionne sans connexion.' },
  { title: 'Sur mobile', text: 'Pensé pour le tactile et installable sur l’écran d’accueil.' },
]

export default function HomePage() {
  return (
    <div className="flex flex-col gap-12 py-6">
      <section className="flex flex-col gap-6">
        <span className="w-fit rounded-full bg-slate-800 px-3 py-1 text-xs text-slate-300">
          Casse-têtes en ligne
        </span>
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Des casse-têtes,{' '}
          <span className="bg-gradient-to-r from-red-400 via-yellow-300 to-blue-400 bg-clip-text text-transparent">
            à votre rythme
          </span>
        </h1>
        <p className="max-w-xl text-lg text-slate-300">
          Un cube, un taquin et d’autres puzzles à jouer dans le navigateur, sur ordinateur comme sur téléphone.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/jeux"
            className="rounded-lg bg-white px-5 py-3 font-medium text-slate-900 transition hover:bg-slate-200 active:scale-[0.98]"
          >
            Voir les jeux
          </Link>
          <Link
            to="/jeux/rubik-3x3"
            className="rounded-lg border border-slate-700 px-5 py-3 font-medium text-slate-100 transition hover:border-slate-500 active:scale-[0.98]"
          >
            Essayer le cube
          </Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {features.map((feature) => (
          <div key={feature.title} className="rounded-xl border border-slate-800 bg-slate-800/40 p-5">
            <h2 className="font-semibold">{feature.title}</h2>
            <p className="mt-1 text-sm text-slate-400">{feature.text}</p>
          </div>
        ))}
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold">À jouer maintenant</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {games.map((game) => (
            <GameCard key={game.slug} game={game} />
          ))}
        </div>
      </section>
    </div>
  )
}

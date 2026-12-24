import { Link } from 'react-router'

export default function HomePage() {
  return (
    <section className="flex flex-col gap-6 py-8">
      <h1 className="text-3xl font-bold tracking-tight">Casse-têtes gratuits</h1>
      <p className="text-slate-300">
        Des puzzles à jouer dans le navigateur, sur ordinateur comme sur téléphone, même hors connexion.
      </p>
      <Link
        to="/jeux"
        className="w-fit rounded-lg bg-white px-5 py-3 font-medium text-slate-900 transition hover:bg-slate-200 active:scale-[0.98]"
      >
        Voir les jeux
      </Link>
    </section>
  )
}

import { Link } from 'react-router'

export default function NotFoundPage() {
  return (
    <section className="flex flex-col items-center gap-4 py-16 text-center">
      <h1 className="text-3xl font-bold">Page introuvable</h1>
      <Link to="/jeux" className="rounded-lg bg-white px-5 py-3 font-medium text-slate-900">
        Voir les jeux
      </Link>
    </section>
  )
}

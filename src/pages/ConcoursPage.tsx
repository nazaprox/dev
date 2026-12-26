import { Link } from 'react-router'
import { CONTESTS, contestStatus } from '../config/contests'
import { readHigh } from '../utils/score'

const STATUS_STYLE = {
  'à venir': 'bg-sky-500/15 text-sky-300',
  'en cours': 'bg-emerald-500/15 text-emerald-300',
  'terminé': 'bg-slate-700 text-slate-300',
} as const

export default function ConcoursPage() {
  return (
    <section className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Concours</h1>
        <p className="mt-1 text-sm text-slate-400">Des défis ponctuels, avec un règlement simple et des récompenses sans argent.</p>
      </div>

      {CONTESTS.map((c) => {
        const status = contestStatus(c)
        const localBest = c.gameSlug === 'vitesse-clic' ? readHigh('clic-10') : 0
        return (
          <article key={c.id} className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-800/40 p-5">
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-xl font-semibold">{c.title}</h2>
              <span className={`rounded-full px-3 py-1 text-xs font-medium ${STATUS_STYLE[status]}`}>{status}</span>
            </div>
            <p className="text-sm text-slate-400">
              Du {new Date(c.start).toLocaleDateString('fr-FR')} au {new Date(c.end).toLocaleDateString('fr-FR')}
            </p>
            <p className="text-sm">
              <span className="font-semibold">Récompense :</span> {c.reward}
            </p>

            <div>
              <h3 className="mb-2 font-semibold">Règlement</h3>
              <ul className="flex list-none flex-col gap-1.5 text-sm text-slate-300">
                {c.rules.map((rule) => (
                  <li key={rule} className="flex gap-2">
                    <span className="text-slate-500">•</span>
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl bg-slate-900/60 p-4 text-sm">
              <p>
                Ton meilleur score sur cet appareil : <strong className="font-mono">{localBest ? localBest.toFixed(1) : '—'}</strong> clics/s
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Les scores sont gardés sur ton appareil. Le classement officiel demandera un serveur, qui n’est pas encore en place.
              </p>
            </div>

            <Link to={`/jeux/${c.gameSlug}`} className="w-fit rounded-xl bg-white px-5 py-3 font-semibold text-slate-900">
              Participer
            </Link>
          </article>
        )
      })}
    </section>
  )
}

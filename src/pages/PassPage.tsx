import { PASSES, PAYMENT_ENABLED, SUPPORT_FCFA } from '../config/shop'

const fmt = (n: number) => `${n.toLocaleString('fr-FR')} FCFA`

export default function PassPage() {
  return (
    <section className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Pass et soutien</h1>
        <p className="mt-1 text-sm text-slate-400">
          Un pass retire les publicités pendant une durée choisie. Les jeux restent identiques pour tout le monde.
        </p>
      </div>

      {!PAYMENT_ENABLED && (
        <p role="status" className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
          Les paiements ne sont pas encore activés. Les prix affichés sont indicatifs.
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        {PASSES.map((pass) => (
          <div key={pass.id} className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-800/40 p-5">
            <h2 className="font-semibold">{pass.label}</h2>
            <p className="text-2xl font-bold tabular-nums">{fmt(pass.priceFcfa)}</p>
            <p className="text-sm text-slate-400">Sans publicité pendant {pass.days} {pass.days > 1 ? 'jours' : 'jour'}.</p>
            <button
              type="button"
              disabled={!PAYMENT_ENABLED}
              className="mt-auto rounded-xl bg-white py-2.5 font-semibold text-slate-900 disabled:opacity-40"
            >
              {PAYMENT_ENABLED ? 'Acheter' : 'Bientôt disponible'}
            </button>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-800/40 p-5">
        <h2 className="font-semibold">Soutenir le site</h2>
        <p className="text-sm text-slate-400">
          Un don volontaire, sans contrepartie dans les jeux. Montant indicatif : {fmt(SUPPORT_FCFA)}.
        </p>
        <button type="button" disabled={!PAYMENT_ENABLED} className="w-fit rounded-xl border border-slate-700 px-5 py-2.5 font-semibold disabled:opacity-40">
          {PAYMENT_ENABLED ? 'Soutenir' : 'Bientôt disponible'}
        </button>
      </div>

      <p className="text-xs text-slate-500">
        Les achats se font uniquement sur ce site, pas de pari, pas de récompense en argent. Conditions de vente et politique de confidentialité : à publier avant l’activation.
      </p>
    </section>
  )
}

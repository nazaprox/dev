import { useEffect, useRef, useState } from 'react'
import {
  GENERATORS,
  UPGRADES,
  buyGenerator,
  buyUpgrade,
  click,
  createClicker,
  generatorCost,
  loadClicker,
  offlineGain,
  owned,
  perSecond,
  saveClicker,
  tick,
  type ClickerState,
} from '../games/clicker/clickerLogic'

const fmt = (n: number) =>
  n < 1000 ? Math.floor(n).toLocaleString('fr-FR') : new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 }).format(n)

export default function ClickerPage() {
  const [start] = useState(() => {
    const loaded = loadClicker()
    return loaded.savedAt ? offlineGain(loaded, Date.now()) : { state: createClicker(), gained: 0 }
  })
  const [state, setState] = useState<ClickerState>(start.state)
  const [welcome, setWelcome] = useState(start.gained)
  const stateRef = useRef(state)
  useEffect(() => {
    stateRef.current = state
  }, [state])

  useEffect(() => {
    const id = window.setInterval(() => setState((s) => tick(s, 0.1)), 100)
    return () => window.clearInterval(id)
  }, [])

  useEffect(() => {
    const id = window.setInterval(() => saveClicker(stateRef.current), 5000)
    const onHide = () => saveClicker(stateRef.current)
    window.addEventListener('pagehide', onHide)
    return () => {
      window.clearInterval(id)
      window.removeEventListener('pagehide', onHide)
    }
  }, [])

  function reset() {
    if (!window.confirm('Effacer toute ta progression ?')) return
    const fresh = createClicker()
    setState(fresh)
    setWelcome(0)
    saveClicker(fresh)
  }

  const rate = perSecond(state)

  return (
    <section className="flex flex-col items-center gap-5">
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight">Clicker</h1>
        <p className="mt-1 text-sm text-slate-400">Clique, achète des générateurs, et laisse les pièces tomber toute seule.</p>
      </div>

      {welcome > 0 && (
        <p className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-300" role="status">
          Pendant ton absence : +{fmt(welcome)} pièces
        </p>
      )}

      <div className="text-center">
        <p className="text-4xl font-bold tabular-nums">{fmt(state.coins)}</p>
        <p className="text-sm text-slate-400">pièces · {fmt(rate)} par seconde · puissance {fmt(state.power)}</p>
      </div>

      <button
        type="button"
        onPointerDown={() => setState((s) => click(s))}
        className="flex h-48 w-48 touch-manipulation select-none items-center justify-center rounded-full bg-amber-400 text-lg font-bold text-amber-950 shadow-[inset_0_-8px_0_rgba(0,0,0,0.2),0_10px_30px_rgba(251,191,36,0.3)] transition-transform active:scale-95"
      >
        Cliquer
      </button>

      <div className="w-full max-w-md">
        <h2 className="mb-2 font-semibold">Générateurs</h2>
        <div className="flex flex-col gap-2">
          {GENERATORS.map((gen) => {
            const count = owned(state, gen.id)
            const cost = generatorCost(gen, count)
            return (
              <button
                key={gen.id}
                type="button"
                disabled={state.coins < cost}
                onClick={() => setState((s) => buyGenerator(s, gen.id))}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-800/50 px-4 py-3 text-left transition enabled:hover:border-slate-600 disabled:opacity-50"
              >
                <span>
                  <span className="font-semibold">{gen.name}</span>
                  <span className="ml-2 text-xs text-slate-400">+{gen.cps}/s · possédés : {count}</span>
                </span>
                <span className="font-mono text-sm">{fmt(cost)}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="w-full max-w-md">
        <h2 className="mb-2 font-semibold">Améliorations</h2>
        <div className="flex flex-col gap-2">
          {UPGRADES.map((u) => {
            const bought = state.bought.includes(u.id)
            return (
              <button
                key={u.id}
                type="button"
                disabled={bought || state.coins < u.cost}
                onClick={() => setState((s) => buyUpgrade(s, u.id))}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-800/50 px-4 py-3 text-left transition enabled:hover:border-slate-600 disabled:opacity-50"
              >
                <span>
                  <span className="font-semibold">{u.name}</span>
                  <span className="ml-2 text-xs text-slate-400">+{u.power} par clic</span>
                </span>
                <span className="font-mono text-sm">{bought ? 'Acheté' : fmt(u.cost)}</span>
              </button>
            )
          })}
        </div>
      </div>

      <button type="button" onClick={reset} className="mt-2 text-sm text-slate-500 underline underline-offset-4">
        Réinitialiser la progression
      </button>
    </section>
  )
}

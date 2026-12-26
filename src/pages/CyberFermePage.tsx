import { useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import {
  GENERATORS,
  MAX_HEAT,
  OPTIMAL_MAX,
  OPTIMAL_MIN,
  UPGRADES,
  activateBoost,
  buyGenerator,
  buyUpgrade,
  canPrestige,
  claimEvent,
  click,
  clickValue,
  createFerme,
  generatorCost,
  isOptimal,
  loadFerme,
  offlineGain,
  owned,
  perSecond,
  prestige,
  prestigeGain,
  saveFerme,
  spawnEvent,
  tick,
  versionName,
  type FermeState,
} from '../games/cyberferme/fermeLogic'
import { playTick } from '../games/cyberferme/sound'

const fmt = (n: number) =>
  n < 1000 ? Math.floor(n).toLocaleString('fr-FR') : new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 }).format(n)

interface Particle {
  id: number
  x: number
  y: number
  text: string
}

export default function CyberFermePage() {
  const [start] = useState(() => {
    const loaded = loadFerme()
    return loaded.savedAt ? offlineGain(loaded, Date.now()) : { state: createFerme(), gained: 0 }
  })
  const [state, setState] = useState<FermeState>(start.state)
  const [welcome, setWelcome] = useState(start.gained)
  const [particles, setParticles] = useState<Particle[]>([])
  const [eventPos, setEventPos] = useState({ x: 50, y: 50 })
  const stateRef = useRef(state)
  stateRef.current = state
  const particleId = useRef(0)
  const surface = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const id = window.setInterval(() => setState((s) => tick(s, 0.1)), 100)
    return () => window.clearInterval(id)
  }, [])

  // Un événement apparaît au hasard toutes les 15 à 30 secondes.
  useEffect(() => {
    let timer: number
    const schedule = () => {
      timer = window.setTimeout(() => {
        setEventPos({ x: 15 + Math.random() * 65, y: 15 + Math.random() * 60 })
        setState((s) => spawnEvent(s))
        schedule()
      }, (15 + Math.random() * 15) * 1000)
    }
    schedule()
    return () => window.clearTimeout(timer)
  }, [])

  useEffect(() => {
    const id = window.setInterval(() => saveFerme(stateRef.current), 5000)
    const onHide = () => saveFerme(stateRef.current)
    window.addEventListener('pagehide', onHide)
    return () => {
      window.clearInterval(id)
      window.removeEventListener('pagehide', onHide)
    }
  }, [])

  function onCpuDown(e: ReactPointerEvent<HTMLButtonElement>) {
    const rect = surface.current?.getBoundingClientRect()
    const x = rect ? e.clientX - rect.left : 0
    const y = rect ? e.clientY - rect.top : 0
    const gain = clickValue(stateRef.current)
    const id = ++particleId.current
    setParticles((p) => [...p.slice(-12), { id, x, y, text: `+${fmt(gain)}` }])
    window.setTimeout(() => setParticles((p) => p.filter((q) => q.id !== id)), 800)
    playTick()
    setState((s) => click(s))
  }

  function reset() {
    if (!window.confirm('Effacer toute ta progression ?')) return
    const fresh = createFerme()
    setState(fresh)
    setWelcome(0)
    saveFerme(fresh)
  }

  function doPrestige() {
    if (!window.confirm(`Réentraîner le modèle ? Tu gagneras ${prestigeGain(state.total)} paramètre(s) et tout le matériel repartira de zéro.`)) return
    setState((s) => prestige(s))
  }

  const zone = isOptimal(state.heat) ? 'Zone optimale : production ×2' : state.throttle > 0 ? 'Thermal throttling : ×0,5' : state.heat > OPTIMAL_MAX ? 'Trop chaud, ralentis !' : 'Trop froid, clique pour monter'
  const heatColor = isOptimal(state.heat) ? 'bg-emerald-400' : state.heat > OPTIMAL_MAX ? 'bg-orange-400' : 'bg-sky-400'

  return (
    <section className="flex flex-col items-center gap-5">
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight">Cyber-Ferme d’IA</h1>
        <p className="mt-1 text-sm text-slate-400">
          Du vieux PC au data center : entraîne des modèles toujours plus puissants.
        </p>
      </div>

      {welcome > 0 && (
        <p className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-300" role="status">
          Pendant ton absence : +{fmt(welcome)} tokens
        </p>
      )}

      <div className="text-center">
        <p className="text-4xl font-bold tabular-nums">{fmt(state.tokens)} <span className="text-lg text-slate-400">tokens</span></p>
        <p className="text-sm text-slate-400">
          {fmt(perSecond(state))} /s · {versionName(state.generation)} · paramètres : {state.params}
        </p>
      </div>

      <div className="w-full max-w-sm">
        <div className="mb-1 flex justify-between text-xs text-slate-400">
          <span>Température</span>
          <span>{Math.round(state.heat)} °C / {MAX_HEAT} °C</span>
        </div>
        <div className="relative h-3 overflow-hidden rounded-full bg-slate-800">
          <div className="absolute top-0 h-full bg-emerald-500/20" style={{ left: `${OPTIMAL_MIN}%`, width: `${OPTIMAL_MAX - OPTIMAL_MIN}%` }} />
          <div className={`h-full rounded-full transition-all duration-150 ${heatColor}`} style={{ width: `${Math.min(100, state.heat)}%` }} />
        </div>
        <p className="mt-1 text-center text-xs text-slate-300">{zone}</p>
      </div>

      <div ref={surface} className="relative flex w-full max-w-sm justify-center py-4">
        <button
          type="button"
          onPointerDown={onCpuDown}
          aria-label="Processeur central"
          className="flex h-52 w-52 touch-manipulation select-none flex-col items-center justify-center rounded-3xl bg-gradient-to-br from-slate-700 to-slate-900 font-mono text-slate-100 shadow-[inset_0_0_0_2px_rgba(255,255,255,0.08),0_10px_40px_rgba(16,185,129,0.25)] transition-transform active:scale-95"
        >
          <span className="text-sm text-emerald-400">CPU</span>
          <span className="mt-1 text-xl font-bold">{fmt(clickValue(state))}</span>
          <span className="text-xs text-slate-400">par clic</span>
        </button>
        {particles.map((p) => (
          <span
            key={p.id}
            className="pointer-events-none absolute animate-[float_0.8s_ease-out_forwards] font-bold text-emerald-300"
            style={{ left: p.x, top: p.y }}
          >
            {p.text}
          </span>
        ))}
        {state.event && (
          <button
            type="button"
            onPointerDown={() => setState((s) => claimEvent(s))}
            className="absolute animate-pulse rounded-xl bg-amber-400 px-3 py-2 text-sm font-bold text-amber-950 shadow-lg"
            style={{ left: `${eventPos.x}%`, top: `${eventPos.y}%` }}
          >
            {state.event.id === 'bug' ? '🐞 Bug critique à corriger' : '⚡ Subvention tech'} · {Math.ceil(state.event.left)} s
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={() => setState((s) => activateBoost(s))}
        disabled={state.boost > 0}
        className="w-full max-w-md rounded-xl border border-sky-500/50 bg-sky-500/10 py-3 font-semibold text-sky-200 disabled:opacity-50"
      >
        {state.boost > 0 ? `Refroidissement azote actif · ×3 (${Math.ceil(state.boost)} s)` : 'Refroidissement azote liquide ×3 · 2 min'}
      </button>

      <div className="w-full max-w-md">
        <h2 className="mb-2 font-semibold">Matériel</h2>
        <div className="flex flex-col gap-2">
          {GENERATORS.map((gen) => {
            const count = owned(state, gen.id)
            const cost = generatorCost(gen, count)
            return (
              <button
                key={gen.id}
                type="button"
                disabled={state.tokens < cost}
                onClick={() => setState((s) => buyGenerator(s, gen.id))}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-800/50 px-4 py-3 text-left transition enabled:hover:border-slate-600 disabled:opacity-50"
              >
                <span>
                  <span className="font-semibold">{gen.name}</span>
                  <span className="ml-2 text-xs text-slate-400">+{fmt(gen.cps)}/s · {count}</span>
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
                disabled={bought || state.tokens < u.cost}
                onClick={() => setState((s) => buyUpgrade(s, u.id))}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-800/50 px-4 py-3 text-left transition enabled:hover:border-slate-600 disabled:opacity-50"
              >
                <span>
                  <span className="font-semibold">{u.name}</span>
                  <span className="ml-2 text-xs text-slate-400">
                    {u.effect === 'cooling' ? `refroidit +${u.amount}/s` : `+${u.amount} par clic`}
                  </span>
                </span>
                <span className="font-mono text-sm">{bought ? 'Acheté' : fmt(u.cost)}</span>
              </button>
            )
          })}
        </div>
      </div>

      {canPrestige(state) && (
        <button
          type="button"
          onClick={doPrestige}
          className="w-full max-w-md rounded-xl bg-gradient-to-r from-fuchsia-500 to-indigo-500 py-4 font-bold text-white shadow-xl active:scale-[0.98]"
        >
          Réentraîner le modèle → {versionName(state.generation + 1)} (+{prestigeGain(state.total)} paramètre{prestigeGain(state.total) > 1 ? 's' : ''})
        </button>
      )}

      <button type="button" onClick={reset} className="mt-2 text-sm text-slate-500 underline underline-offset-4">
        Réinitialiser la progression
      </button>
    </section>
  )
}

import { useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import {
  ACHIEVEMENTS,
  ALGOS,
  BUILDINGS,
  HEAT_MAX,
  HEAT_MIN,
  PRESTIGE_AT,
  SKILLS,
  availableParams,
  buildingCost,
  buildingCostN,
  buyAlgo,
  buyBuildingN,
  buySkill,
  canPrestige,
  claimEvent,
  click,
  clickPower,
  createFerme,
  formatNumber,
  isBlocked,
  isOptimal,
  loadFerme,
  maxBuyable,
  milestoneMultiplier,
  offlineGain,
  optimalRange,
  owned,
  prestige,
  prestigeGain,
  production,
  saveFerme,
  tick,
  versionName,
  type BuildingId,
  type EventId,
  type FermeState,
} from '../games/cyberferme/fermeLogic'
import { playTick } from '../games/cyberferme/sound'

type Tab = 'materiel' | 'algos' | 'prestige'
type Quantity = 1 | 10 | 'max'

interface Particle {
  id: number
  x: number
  y: number
  text: string
}

const STAGES = [
  { min: 0, name: 'Chambre étudiante', icon: '🛏️', from: 'from-slate-700', to: 'to-slate-900' },
  { min: 1e4, name: 'Garage', icon: '🔧', from: 'from-amber-800', to: 'to-slate-900' },
  { min: 1e6, name: 'Salle serveur', icon: '🖥️', from: 'from-sky-800', to: 'to-slate-950' },
  { min: 1e8, name: 'Data center orbital', icon: '🛰️', from: 'from-indigo-700', to: 'to-black' },
]

const EVENT_LABELS: Record<EventId, string> = {
  subvention: '🟢 Subvention Open-Source',
  frenzy: '⚡ Frénésie de tokens',
  quantum: '🔵 Surcharge quantique',
  trap: '🔴 Prompt malveillant',
}

const EVENT_MESSAGES: Record<EventId, string> = {
  subvention: 'Subvention reçue : tokens ajoutés.',
  frenzy: 'Frénésie : production ×7 pendant 45 s.',
  quantum: 'Surcharge quantique : clic ×77 pendant 15 s.',
  trap: 'Piège ! −5 % de tokens. Succès secret débloqué.',
}

function stageOf(total: number) {
  return [...STAGES].reverse().find((st) => total >= st.min) ?? STAGES[0]
}

// Chargement initial : restaure la sauvegarde et calcule les gains hors ligne.
function startState(): { state: FermeState; gained: number } {
  const loaded = loadFerme()
  return loaded.savedAt ? offlineGain(loaded, Date.now()) : { state: createFerme(), gained: 0 }
}

export default function CyberFermePage() {
  const [start] = useState(startState)
  const [state, setState] = useState<FermeState>(start.state)
  const [offlineShown, setOfflineShown] = useState(start.gained)
  const [tab, setTab] = useState<Tab>('materiel')
  const [quantity, setQuantity] = useState<Quantity>(1)
  const [particles, setParticles] = useState<Particle[]>([])
  const [message, setMessage] = useState<string | null>(null)
  const stateRef = useRef(state)
  const lastTick = useRef<number | null>(null)
  const particleId = useRef(0)
  const messageTimer = useRef<number | undefined>(undefined)
  const cpu = useRef<HTMLButtonElement>(null)
  const surface = useRef<HTMLDivElement>(null)

  useEffect(() => {
    stateRef.current = state
  }, [state])

  // Boucle en temps réel : le delta réel reste juste même si l'onglet est en arrière-plan.
  useEffect(() => {
    const id = window.setInterval(() => {
      const now = Date.now()
      const previous = lastTick.current ?? now
      const dt = Math.min((now - previous) / 1000, 3600)
      lastTick.current = now
      setState((s) => tick(s, dt))
    }, 100)
    return () => window.clearInterval(id)
  }, [])

  // Sauvegarde toutes les 10 secondes et à la fermeture de l'onglet.
  useEffect(() => {
    const id = window.setInterval(() => saveFerme(stateRef.current), 10000)
    const onHide = () => saveFerme(stateRef.current)
    window.addEventListener('pagehide', onHide)
    return () => {
      window.clearInterval(id)
      window.removeEventListener('pagehide', onHide)
    }
  }, [])

  useEffect(() => () => window.clearTimeout(messageTimer.current), [])

  function flash(text: string) {
    setMessage(text)
    window.clearTimeout(messageTimer.current)
    messageTimer.current = window.setTimeout(() => setMessage(null), 3000)
  }

  function onCpuDown(e: ReactPointerEvent<HTMLButtonElement>) {
    const current = stateRef.current
    if (isBlocked(current)) return
    const rect = surface.current?.getBoundingClientRect()
    const x = rect ? e.clientX - rect.left : 0
    const y = rect ? e.clientY - rect.top : 0
    const value = clickPower(current)
    const id = ++particleId.current
    setParticles((p) => [...p.slice(-10), { id, x, y, text: `+${formatNumber(value)}` }])
    window.setTimeout(() => setParticles((p) => p.filter((q) => q.id !== id)), 800)
    playTick(current.heat)
    const el = cpu.current
    if (el) {
      el.classList.remove('animate-shake')
      void el.offsetWidth
      el.classList.add('animate-shake')
    }
    setState((s) => click(s))
  }

  function onClaim() {
    const event = stateRef.current.event
    if (!event) return
    flash(EVENT_MESSAGES[event.id])
    setState((s) => claimEvent(s))
  }

  function amountFor(id: BuildingId): number {
    return quantity === 'max' ? maxBuyable(state, id) : quantity
  }

  function reset() {
    if (!window.confirm('Effacer toute ta progression ?')) return
    const fresh = createFerme()
    setState(fresh)
    setOfflineShown(0)
    saveFerme(fresh)
  }

  function doPrestige() {
    const gain = prestigeGain(state.total)
    if (!window.confirm(`Réentraîner le modèle ? Tu gagneras ${gain} paramètre(s) et le matériel repartira de zéro.`)) return
    setState((s) => prestige(s))
  }

  const prod = production(state)
  const stage = stageOf(state.total)
  const [lo, hi] = optimalRange(state)
  const heatPct = ((state.heat - HEAT_MIN) / (HEAT_MAX - HEAT_MIN)) * 100
  const heatBar = isBlocked(state) ? 'bg-red-600' : state.heat > hi ? 'bg-red-500' : isOptimal(state) ? 'bg-emerald-400' : 'bg-sky-400'
  const unlocked = new Set(state.achievements)
  const progressToPrestige = Math.min(100, (state.total / PRESTIGE_AT) * 100)

  return (
    <section className="relative left-1/2 flex w-[min(72rem,100vw)] -translate-x-1/2 flex-col gap-6 px-4">
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight">Cyber-Ferme d’IA</h1>
        <p className="mt-1 text-sm text-slate-400">Du vieux PC au data center : clique, garde la puce au frais, réentraîne tes modèles.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Colonne gauche : action */}
        <div className="flex flex-col items-center gap-4 rounded-3xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="text-center">
            <p className="text-4xl font-bold tabular-nums" data-testid="tokens">{formatNumber(state.tokens)}</p>
            <p className="text-sm text-slate-400" data-testid="tps">tokens · {formatNumber(prod)} /s</p>
          </div>

          <div ref={surface} className="relative flex w-full justify-center py-2">
            <button
              ref={cpu}
              type="button"
              onPointerDown={onCpuDown}
              disabled={isBlocked(state)}
              aria-label="Processeur central"
              data-testid="cpu"
              className="flex h-44 w-44 touch-manipulation select-none flex-col items-center justify-center rounded-3xl bg-gradient-to-br from-slate-700 to-slate-900 font-mono text-slate-100 shadow-[inset_0_0_0_2px_rgba(255,255,255,0.08),0_10px_40px_rgba(16,185,129,0.25)] transition-transform active:scale-95 disabled:opacity-60"
            >
              <span className="text-xs text-emerald-400">CPU</span>
              <span className="mt-1 text-lg font-bold">{formatNumber(clickPower(state))}</span>
              <span className="text-[10px] text-slate-400">par clic</span>
            </button>
            {particles.map((p) => (
              <span key={p.id} className="pointer-events-none absolute animate-float font-bold text-emerald-300" style={{ left: p.x, top: p.y }}>
                {p.text}
              </span>
            ))}
          </div>

          <div className="w-full">
            <div className="mb-1 flex justify-between text-xs text-slate-400">
              <span>Température</span>
              <span className="tabular-nums" data-testid="heat">{Math.round(state.heat)} °C</span>
            </div>
            <div className="relative h-4 overflow-hidden rounded-full bg-slate-800">
              <div className="absolute top-0 h-full bg-emerald-500/20" style={{ left: `${((lo - HEAT_MIN) / (HEAT_MAX - HEAT_MIN)) * 100}%`, width: `${((hi - lo) / (HEAT_MAX - HEAT_MIN)) * 100}%` }} />
              <div className={`h-full rounded-full transition-all duration-150 ${heatBar}`} style={{ width: `${heatPct}%` }} />
            </div>
            <p className="mt-1 text-center text-xs text-slate-300">
              {isBlocked(state)
                ? `Surchauffe ! Puce bloquée ${Math.ceil(state.blockLeft)} s`
                : isOptimal(state)
                  ? 'Zone optimale : production ×2'
                  : state.heat > hi
                    ? 'Trop chaud, ralentis'
                    : 'Froid, clique pour monter'}
            </p>
            <p className="mt-1 text-center text-[11px] text-slate-500">Zone {lo}–{hi} °C · clic +3 °C · refroidissement −4 °C/s</p>
          </div>

          {state.frenzy > 0 && <p className="rounded-lg bg-fuchsia-500/20 px-3 py-1 text-sm text-fuchsia-200">Frénésie ×7 · {Math.ceil(state.frenzy)} s</p>}
          {state.quantum > 0 && <p className="rounded-lg bg-indigo-500/20 px-3 py-1 text-sm text-indigo-200">Surcharge quantique ×77 · {Math.ceil(state.quantum)} s</p>}
        </div>

        {/* Colonne centrale : évolution, événements, succès */}
        <div className="flex flex-col gap-4">
          <div className={`relative flex min-h-64 flex-col items-center justify-center overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-b ${stage.from} ${stage.to} p-6`}>
            <p className="text-6xl" aria-hidden="true">{stage.icon}</p>
            <p className="mt-3 text-lg font-semibold" data-testid="stage">{stage.name}</p>
            <p className="text-xs text-slate-400">{versionName(state.generation)} · {formatNumber(state.total)} tokens produits</p>
            <div className="mt-4 flex max-w-xs flex-wrap justify-center gap-1">
              {Array.from({ length: Math.min(60, BUILDINGS.reduce((n, b) => n + owned(state, b.id), 0)) }).map((_, i) => (
                <span key={i} className="h-2 w-2 rounded-sm bg-emerald-400/80" />
              ))}
            </div>
            {state.event && (
              <button
                type="button"
                onPointerDown={onClaim}
                data-testid="event"
                className="absolute animate-pulse rounded-xl bg-amber-400 px-3 py-2 text-xs font-bold text-amber-950 shadow-lg"
                style={{ left: `${state.event.x}%`, top: `${state.event.y}%` }}
              >
                {EVENT_LABELS[state.event.id]} · {Math.ceil(state.event.left)} s
              </button>
            )}
            {message && (
              <p role="status" className="absolute bottom-3 left-3 right-3 rounded-lg bg-slate-950/80 px-3 py-2 text-center text-xs text-white">
                {message}
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
            <div className="mb-2 flex justify-between text-sm">
              <span className="font-semibold">Succès</span>
              <span className="text-slate-400">{state.achievements.length} / {ACHIEVEMENTS.length} · bonus +{state.achievements.length}%</span>
            </div>
            <ul className="grid max-h-72 grid-cols-1 gap-1.5 overflow-y-auto pr-1 text-xs sm:grid-cols-2">
              {ACHIEVEMENTS.map((a) => {
                const done = unlocked.has(a.id)
                const label = a.hidden && !done ? 'Succès secret' : a.name
                return (
                  <li key={a.id} className={`rounded-md px-2 py-1.5 ${done ? 'bg-emerald-500/15 text-emerald-300' : 'bg-slate-800 text-slate-500'}`}>
                    {done ? '✓ ' : ''}
                    {label}
                  </li>
                )
              })}
            </ul>
          </div>
        </div>

        {/* Colonne droite : boutique à onglets */}
        <div className="flex flex-col gap-3 rounded-3xl border border-slate-800 bg-slate-900/60 p-4">
          <div role="tablist" className="grid grid-cols-3 gap-1 rounded-xl bg-slate-800 p-1 text-xs sm:text-sm">
            {(['materiel', 'algos', 'prestige'] as Tab[]).map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={`whitespace-nowrap rounded-lg py-2 font-medium ${tab === t ? 'bg-white text-slate-900' : 'text-slate-300'}`}
              >
                {t === 'materiel' ? 'Matériel' : t === 'algos' ? 'Algos' : 'Prestige'}
              </button>
            ))}
          </div>

          {tab === 'materiel' && (
            <>
              <div role="radiogroup" aria-label="Quantité à acheter" className="flex gap-1 text-xs">
                {([1, 10, 'max'] as Quantity[]).map((q) => (
                  <button
                    key={String(q)}
                    type="button"
                    role="radio"
                    aria-checked={quantity === q}
                    onClick={() => setQuantity(q)}
                    className={`flex-1 rounded-lg py-1.5 font-semibold ${quantity === q ? 'bg-slate-200 text-slate-900' : 'bg-slate-800 text-slate-300'}`}
                  >
                    {q === 'max' ? 'Max' : `×${q}`}
                  </button>
                ))}
              </div>
              <div className="flex flex-col gap-2">
                {BUILDINGS.map((b) => {
                  const count = owned(state, b.id)
                  const amount = amountFor(b.id)
                  const cost = amount > 0 ? buildingCostN(b, count, amount) : buildingCost(b, count)
                  const next = [25, 50, 100, 200].find((t) => t > count)
                  return (
                    <button
                      key={b.id}
                      type="button"
                      disabled={amount <= 0}
                      onClick={() => setState((s) => buyBuildingN(s, b.id, amount))}
                      className="flex flex-col gap-1 rounded-xl border border-slate-800 bg-slate-800/50 px-3 py-2.5 text-left enabled:hover:border-slate-600 disabled:opacity-50"
                    >
                      <span className="flex justify-between gap-2 text-sm">
                        <span className="font-semibold">{b.name}</span>
                        <span className="whitespace-nowrap font-mono">
                          {amount > 0 ? `${amount} · ` : ''}
                          {formatNumber(cost)}
                        </span>
                      </span>
                      <span className="flex justify-between text-xs text-slate-400">
                        <span>+{formatNumber(b.tps * milestoneMultiplier(count))}/s · possédés {count}</span>
                        <span>{next ? `palier ${next}` : 'paliers atteints'}</span>
                      </span>
                    </button>
                  )
                })}
              </div>
            </>
          )}

          {tab === 'algos' && (
            <div className="flex flex-col gap-2">
              {ALGOS.map((a) => {
                const bought = state.algos.includes(a.id)
                return (
                  <button
                    key={a.id}
                    type="button"
                    disabled={bought || state.tokens < a.cost}
                    onClick={() => setState((s) => buyAlgo(s, a.id))}
                    className="flex flex-col gap-1 rounded-xl border border-slate-800 bg-slate-800/50 px-3 py-2.5 text-left enabled:hover:border-slate-600 disabled:opacity-50"
                  >
                    <span className="flex justify-between gap-2 text-sm">
                      <span className="font-semibold">{a.name}</span>
                      <span className="whitespace-nowrap font-mono">{bought ? 'Acheté' : formatNumber(a.cost)}</span>
                    </span>
                    <span className="text-xs text-slate-400">{a.description}</span>
                  </button>
                )
              })}
            </div>
          )}

          {tab === 'prestige' && (
            <div className="flex flex-col gap-3">
              <p className="text-sm text-slate-300">
                Paramètres d’or : <strong>{state.params}</strong> · disponibles : <strong>{availableParams(state)}</strong> · bonus production +{state.params * 5}%
              </p>
              <div>
                <div className="mb-1 flex justify-between text-xs text-slate-400">
                  <span>Progression vers le réentraînement</span>
                  <span>{formatNumber(state.total)} / {formatNumber(PRESTIGE_AT)}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                  <div className="h-full rounded-full bg-fuchsia-400 transition-all" style={{ width: `${progressToPrestige}%` }} />
                </div>
              </div>
              {SKILLS.map((sk) => {
                const bought = state.skills.includes(sk.id)
                return (
                  <button
                    key={sk.id}
                    type="button"
                    disabled={bought || availableParams(state) < sk.cost}
                    onClick={() => setState((s) => buySkill(s, sk.id))}
                    className="flex flex-col gap-1 rounded-xl border border-slate-800 bg-slate-800/50 px-3 py-2.5 text-left enabled:hover:border-slate-600 disabled:opacity-50"
                  >
                    <span className="flex justify-between gap-2 text-sm">
                      <span className="font-semibold">{sk.name}</span>
                      <span className="whitespace-nowrap">{bought ? 'Débloqué' : `${sk.cost} params`}</span>
                    </span>
                    <span className="text-xs text-slate-400">{sk.description}</span>
                  </button>
                )
              })}
              <button
                type="button"
                onClick={doPrestige}
                disabled={!canPrestige(state)}
                className="rounded-xl bg-gradient-to-r from-fuchsia-500 to-indigo-500 py-3 font-bold text-white disabled:opacity-40"
              >
                {canPrestige(state)
                  ? `Réentraîner → ${versionName(state.generation + 1)} (+${prestigeGain(state.total)} paramètre${prestigeGain(state.total) > 1 ? 's' : ''})`
                  : 'Réentraînement à 1 000 000 tokens'}
              </button>
              <p className="text-xs text-slate-500">Algorithmes et matériel sont perdus au réentraînement. Les paramètres et succès restent.</p>
            </div>
          )}
        </div>
      </div>

      {offlineShown > 0 && (
        <div role="dialog" aria-label="Gains hors ligne" className="fixed inset-x-4 bottom-6 z-20 mx-auto max-w-sm rounded-2xl border border-emerald-500/40 bg-slate-900 p-5 shadow-2xl">
          <p className="font-semibold">Vos serveurs ont tourné pendant ton absence</p>
          <p className="mt-1 text-2xl font-bold text-emerald-300">+{formatNumber(offlineShown)} tokens</p>
          <button type="button" onClick={() => setOfflineShown(0)} className="mt-3 w-full rounded-xl bg-white py-2.5 font-semibold text-slate-900">
            Super
          </button>
        </div>
      )}

      <button type="button" onClick={reset} className="self-center text-sm text-slate-500 underline underline-offset-4">
        Réinitialiser la progression
      </button>
    </section>
  )
}

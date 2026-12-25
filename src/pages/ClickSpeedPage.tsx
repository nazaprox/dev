import { useEffect, useRef, useState } from 'react'
import { DURATIONS, clicksPerSecond, rankFor, type Duration } from '../games/clickspeed/clickSpeedLogic'
import { readHigh, saveHigh } from '../utils/score'

type Phase = 'ready' | 'running' | 'done'

export default function ClickSpeedPage() {
  const [duration, setDuration] = useState<Duration>(5)
  const [phase, setPhase] = useState<Phase>('ready')
  const [clicks, setClicks] = useState(0)
  const [remaining, setRemaining] = useState<number>(5)
  const [result, setResult] = useState<{ cps: number; rank: string } | null>(null)
  const [record, setRecord] = useState(() => readHigh('clic-5'))
  const clicksRef = useRef(0)
  const startedAt = useRef(0)

  useEffect(() => {
    setRecord(readHigh(`clic-${duration}`))
  }, [duration])

  useEffect(() => {
    if (phase !== 'running') return
    const id = window.setInterval(() => {
      const elapsed = (performance.now() - startedAt.current) / 1000
      const left = Math.max(0, duration - elapsed)
      setRemaining(left)
      if (left <= 0) {
        const cps = clicksPerSecond(clicksRef.current, duration)
        setRecord(saveHigh(`clic-${duration}`, cps))
        setResult({ cps, rank: rankFor(cps) })
        setPhase('done')
      }
    }, 50)
    return () => window.clearInterval(id)
  }, [phase, duration])

  function tap() {
    if (phase === 'done') return
    if (phase === 'ready') {
      startedAt.current = performance.now()
      clicksRef.current = 1
      setClicks(1)
      setRemaining(duration)
      setPhase('running')
      return
    }
    clicksRef.current += 1
    setClicks(clicksRef.current)
  }

  function restart() {
    clicksRef.current = 0
    setClicks(0)
    setRemaining(duration)
    setResult(null)
    setPhase('ready')
  }

  return (
    <section className="flex flex-col items-center gap-5">
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight">Vitesse de clic</h1>
        <p className="mt-1 text-sm text-slate-400">Clique le plus vite possible pendant {duration} secondes.</p>
      </div>

      {phase === 'ready' && (
        <div role="radiogroup" aria-label="Durée" className="flex gap-2">
          {DURATIONS.map((d) => (
            <button
              key={d}
              type="button"
              role="radio"
              aria-checked={duration === d}
              onClick={() => {
                setDuration(d)
                setRemaining(d)
              }}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition active:scale-95 ${
                duration === d ? 'bg-white text-slate-900' : 'bg-slate-800 text-slate-300'
              }`}
            >
              {d} s
            </button>
          ))}
        </div>
      )}

      <div className="grid w-full max-w-sm grid-cols-3 gap-3 text-center">
        <div className="rounded-2xl border border-slate-800 bg-slate-800/50 p-3">
          <p className="text-xs uppercase tracking-wider text-slate-400">Clics</p>
          <p className="text-2xl font-bold tabular-nums">{clicks}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-800/50 p-3">
          <p className="text-xs uppercase tracking-wider text-slate-400">Temps</p>
          <p className="text-2xl font-bold tabular-nums">{remaining.toFixed(1)}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-800/50 p-3">
          <p className="text-xs uppercase tracking-wider text-slate-400">Record {duration} s</p>
          <p className="text-2xl font-bold tabular-nums">{record ? record.toFixed(1) : '—'}</p>
        </div>
      </div>

      <button
        type="button"
        onPointerDown={tap}
        aria-label="Zone de clic"
        className="flex aspect-square w-full max-w-sm touch-manipulation select-none items-center justify-center rounded-3xl bg-gradient-to-br from-fuchsia-500 to-indigo-600 text-2xl font-bold text-white shadow-2xl active:scale-[0.99]"
      >
        {phase === 'ready' && 'Clique ici pour commencer'}
        {phase === 'running' && 'Continue !'}
        {phase === 'done' && result && (
          <span className="text-center">
            <span className="block text-5xl tabular-nums">{result.cps.toFixed(1)}</span>
            <span className="block text-base font-medium opacity-90">clics par seconde</span>
            <span className="mt-2 block text-lg">{result.rank}</span>
          </span>
        )}
      </button>

      {phase === 'done' && (
        <button type="button" onClick={restart} className="w-full max-w-sm rounded-xl bg-white py-3.5 font-semibold text-slate-900 active:scale-[0.98]">
          Rejouer
        </button>
      )}
    </section>
  )
}

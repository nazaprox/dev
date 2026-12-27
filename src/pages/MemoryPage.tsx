import { useEffect, useRef, useState } from 'react'
import { flip, isWon, newGame, resolve, type MemoryState } from '../games/memory/memoryLogic'
import { useTimer } from '../hooks/useTimer'
import { formatTime } from '../utils/score'

export default function MemoryPage() {
  const [size, setSize] = useState<4 | 6>(4)
  const [game, setGame] = useState<MemoryState>(() => newGame(4))
  const [started, setStarted] = useState(false)
  const won = isWon(game)
  const { seconds, reset } = useTimer(started && !won)
  const hideTimer = useRef<number | undefined>(undefined)

  useEffect(() => {
    if (!game.locked) return
    hideTimer.current = window.setTimeout(() => setGame((g) => resolve(g)), 800)
    return () => window.clearTimeout(hideTimer.current)
  }, [game.locked])

  function start(next: 4 | 6) {
    setSize(next)
    setGame(newGame(next))
    setStarted(false)
    reset()
  }

  function onCard(index: number) {
    if (!started) setStarted(true)
    setGame((g) => flip(g, index))
  }

  return (
    <section className="flex flex-col items-center gap-5">
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight">Memory</h1>
        <p className="mt-1 text-sm text-slate-400">Retourne deux cartes pour trouver les paires identiques.</p>
      </div>

      <div className="flex gap-2" role="radiogroup" aria-label="Taille de la grille">
        {([4, 6] as const).map((s) => (
          <button
            key={s}
            type="button"
            role="radio"
            aria-checked={size === s}
            onClick={() => start(s)}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold ${size === s ? 'bg-white text-slate-900' : 'bg-slate-800 text-slate-300'}`}
          >
            {s}×{s}
          </button>
        ))}
      </div>

      <div className="flex w-full max-w-md justify-between text-sm text-slate-400">
        <span>Coups : <strong className="text-white">{game.moves}</strong></span>
        <span>Temps : <strong className="font-mono text-white">{formatTime(seconds * 1000)}</strong></span>
      </div>

      <div
        className="grid w-full max-w-md gap-2"
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      >
        {game.cards.map((card, index) => {
          const shown = game.flipped.includes(index) || game.matched.includes(index)
          const done = game.matched.includes(index)
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onCard(index)}
              aria-label={shown ? `Carte ${card.symbol}` : 'Carte cachée'}
              className={`flex aspect-square items-center justify-center rounded-xl text-2xl transition-transform duration-200 active:scale-95 ${
                shown ? (done ? 'bg-emerald-500/30 ring-2 ring-emerald-400' : 'bg-white text-slate-900') : 'bg-slate-700 hover:bg-slate-600'
              } ${size === 6 ? 'text-lg' : ''}`}
            >
              {shown ? card.symbol : '?'}
            </button>
          )
        })}
      </div>

      <p className="min-h-6 text-center text-emerald-400" role="status">
        {won ? `Bravo ! Trouvé en ${game.moves} coups et ${formatTime(seconds * 1000)}.` : ''}
      </p>

      <button type="button" onClick={() => start(size)} className="w-full max-w-md rounded-xl bg-white py-3 font-semibold text-slate-900">
        Nouvelle partie
      </button>
    </section>
  )
}

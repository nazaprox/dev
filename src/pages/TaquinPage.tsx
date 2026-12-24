import { useEffect, useState } from 'react'
import TaquinBoard from '../games/taquin/TaquinBoard'
import { isSolved, moveTile, shuffle, solvedBoard, type Board } from '../games/taquin/taquinLogic'

const SIZES = [3, 4, 5, 6, 7] as const

function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export default function TaquinPage() {
  const [size, setSize] = useState<number>(4)
  const [board, setBoard] = useState<Board>(() => solvedBoard(4))
  const [moves, setMoves] = useState(0)
  const [seconds, setSeconds] = useState(0)
  const [playing, setPlaying] = useState(false)

  const solved = playing && isSolved(board)

  useEffect(() => {
    if (!playing || solved) return
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => window.clearInterval(id)
  }, [playing, solved])

  function resetFor(nextSize: number) {
    setSize(nextSize)
    setBoard(solvedBoard(nextSize))
    setMoves(0)
    setSeconds(0)
    setPlaying(false)
  }

  function newGame() {
    setBoard(shuffle(size))
    setMoves(0)
    setSeconds(0)
    setPlaying(true)
  }

  function handleTileClick(index: number) {
    if (!playing || solved) return
    const next = moveTile(board, size, index)
    if (next === board) return
    setBoard(next)
    setMoves((m) => m + 1)
  }

  return (
    <section className="flex flex-col items-center gap-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight">Taquin</h1>
        <p className="mt-1 text-sm text-slate-400">
          Glisse les tuiles vers la case vide pour les remettre dans l’ordre.
        </p>
      </div>

      <div role="radiogroup" aria-label="Taille de la grille" className="flex gap-2">
        {SIZES.map((s) => (
          <button
            key={s}
            type="button"
            role="radio"
            aria-checked={size === s}
            onClick={() => resetFor(s)}
            className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition active:scale-95 ${
              size === s
                ? 'bg-white text-slate-900 shadow-lg'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            {s}×{s}
          </button>
        ))}
      </div>

      <div className="grid w-full max-w-md grid-cols-2 gap-3">
        <div className="rounded-2xl border border-slate-800 bg-slate-800/50 p-4 text-center">
          <p className="text-xs uppercase tracking-wider text-slate-400">Coups</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">{moves}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-800/50 p-4 text-center">
          <p className="text-xs uppercase tracking-wider text-slate-400">Temps</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{formatTime(seconds)}</p>
        </div>
      </div>

      <TaquinBoard board={board} size={size} onTileClick={handleTileClick} />

      <div className="min-h-14 w-full max-w-md" role="status">
        {solved && (
          <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-center">
            <p className="font-semibold text-emerald-300">Bravo, c’est résolu !</p>
            <p className="text-sm text-emerald-200/80">
              {moves} coups en {formatTime(seconds)}
            </p>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={newGame}
        className="w-full max-w-md rounded-xl bg-white px-4 py-3.5 font-semibold text-slate-900 shadow-lg transition hover:bg-slate-200 active:scale-[0.98]"
      >
        {playing ? 'Nouvelle partie' : 'Commencer'}
      </button>
    </section>
  )
}

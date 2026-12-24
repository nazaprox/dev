import { useEffect, useState } from 'react'
import TaquinBoard from '../games/taquin/TaquinBoard'
import { isSolved, moveTile, shuffle, solvedBoard, type Board } from '../games/taquin/taquinLogic'

const SIZE = 4

function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export default function TaquinPage() {
  const [board, setBoard] = useState<Board>(() => solvedBoard(SIZE))
  const [moves, setMoves] = useState(0)
  const [seconds, setSeconds] = useState(0)
  const [playing, setPlaying] = useState(false)

  const solved = playing && isSolved(board)

  useEffect(() => {
    if (!playing || solved) return
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => window.clearInterval(id)
  }, [playing, solved])

  function newGame() {
    setBoard(shuffle(SIZE))
    setMoves(0)
    setSeconds(0)
    setPlaying(true)
  }

  function handleTileClick(index: number) {
    if (!playing || solved) return
    const next = moveTile(board, SIZE, index)
    if (next === board) return
    setBoard(next)
    setMoves((m) => m + 1)
  }

  return (
    <section className="flex flex-col items-center gap-6">
      <h1 className="text-2xl font-bold tracking-tight">Taquin 4x4</h1>

      <div className="flex w-full max-w-sm justify-between text-sm text-slate-400">
        <span>Coups : <strong className="text-white">{moves}</strong></span>
        <span>Temps : <strong className="font-mono text-white">{formatTime(seconds)}</strong></span>
      </div>

      <TaquinBoard board={board} size={SIZE} onTileClick={handleTileClick} />

      <p className="min-h-6 text-center text-sm text-emerald-400" role="status">
        {solved ? `Bravo, résolu en ${moves} coups et ${formatTime(seconds)} !` : ''}
      </p>

      <button
        onClick={newGame}
        className="w-full max-w-sm rounded-lg bg-white px-4 py-3 font-medium text-slate-900 active:scale-[0.98]"
      >
        {playing ? 'Nouvelle partie' : 'Commencer'}
      </button>
    </section>
  )
}

import { useState } from 'react'
import Cube3D from '../games/rubik3x3/Cube3D'
import { FACES, randomScramble } from '../games/rubik3x3/cubeLogic'
import { applyMove, createCube, inverseMove, isCubeSolved } from '../games/rubik3x3/cubeState'
import { useBest } from '../hooks/useBest'
import { useTimer } from '../hooks/useTimer'
import { formatTime } from '../utils/score'

type Mode = 'free' | 'scrambling' | 'playing' | 'solving'

export default function CubePage() {
  const [cube, setCube] = useState(createCube)
  const [queue, setQueue] = useState<string[]>([])
  const [history, setHistory] = useState<string[]>([])
  const [mode, setMode] = useState<Mode>('free')
  const [moves, setMoves] = useState(0)

  const busy = mode === 'scrambling' || mode === 'solving'
  const solved = mode === 'playing' && moves > 0 && queue.length === 0 && isCubeSolved(cube)
  const { seconds, reset } = useTimer(mode === 'playing' && moves > 0 && !solved)
  const best = useBest('cube-3x3', solved, seconds)

  function clear() {
    setCube(createCube())
    setQueue([])
    setHistory([])
    setMoves(0)
    setMode('free')
    reset()
  }

  function scramble() {
    clear()
    setQueue(randomScramble())
    setMode('scrambling')
  }

  function solve() {
    setQueue([...history].reverse().map(inverseMove))
    setMode('solving')
  }

  function play(move: string) {
    if (busy || solved) return
    setQueue((q) => [...q, move])
    setMoves((m) => m + 1)
  }

  function handleMoveEnd() {
    const move = queue[0]
    setCube((c) => applyMove(c, move))
    setQueue((q) => q.slice(1))
    if (mode !== 'solving') setHistory((h) => [...h, move])
    if (queue.length === 1) {
      if (mode === 'scrambling') setMode('playing')
      if (mode === 'solving') {
        setHistory([])
        setMode('free')
      }
    }
  }

  return (
    <section className="flex flex-col items-center gap-4">
      <h1 className="text-3xl font-bold tracking-tight">Rubik’s Cube</h1>
      <p className="text-sm text-slate-400">
        Coups : <strong className="text-white">{moves}</strong> · Temps :{' '}
        <strong className="font-mono text-white">{formatTime(seconds)}</strong> · Record :{' '}
        <strong className="font-mono text-white">{best === null ? '—' : formatTime(best)}</strong>
      </p>
      <Cube3D cube={cube} move={queue[0]} duration={busy ? 0.08 : 0.2} onMoveEnd={handleMoveEnd} />
      <p className="min-h-6 text-center text-emerald-400" role="status">
        {solved ? `Bravo, résolu en ${moves} coups !` : ''}
      </p>
      <div className="grid w-full max-w-md grid-cols-6 gap-2">
        {['', "'"].flatMap((modifier) =>
          FACES.map((face) => (
            <button
              key={face + modifier}
              type="button"
              disabled={busy}
              onClick={() => play(face + modifier)}
              className="touch-manipulation rounded-xl bg-slate-800 py-3 font-semibold active:scale-95 disabled:opacity-40"
            >
              {face + modifier}
            </button>
          )),
        )}
      </div>
      <div className="flex w-full max-w-md gap-2">
        <button type="button" onClick={scramble} disabled={busy} className="flex-1 rounded-xl bg-white py-3 font-semibold text-slate-900 disabled:opacity-40">
          Mélanger
        </button>
        <button type="button" onClick={solve} disabled={busy || queue.length > 0 || history.length === 0} className="flex-1 rounded-xl border border-slate-700 py-3 font-semibold disabled:opacity-40">
          Résoudre
        </button>
        <button type="button" onClick={clear} className="flex-1 rounded-xl border border-slate-700 py-3 font-semibold">
          Réinitialiser
        </button>
      </div>
    </section>
  )
}

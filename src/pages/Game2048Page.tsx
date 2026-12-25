import { useEffect, useRef, useState } from 'react'
import Board2048 from '../games/game2048/Board2048'
import { addRandomTile, canMove, hasWon, move, newBoard, type Board, type Direction } from '../games/game2048/logic2048'
import { readHigh, saveHigh } from '../utils/score'

interface State {
  board: Board
  score: number
}

function freshGame(): State {
  return { board: addRandomTile(addRandomTile(newBoard())), score: 0 }
}

function applyMove(state: State, dir: Direction): State {
  const result = move(state.board, dir)
  if (!result.moved) return state
  return { board: addRandomTile(result.board), score: state.score + result.gained }
}

export default function Game2048Page() {
  const [state, setState] = useState<State>(freshGame)
  const [best, setBest] = useState<number>(() => readHigh('2048'))
  const [keepGoing, setKeepGoing] = useState(false)
  const start = useRef<{ x: number; y: number } | null>(null)

  const won = hasWon(state.board) && !keepGoing
  const over = !won && !canMove(state.board)
  const blocked = won || over

  useEffect(() => {
    if (state.score > best) setBest(saveHigh('2048', state.score))
  }, [state.score, best])

  useEffect(() => {
    const keys: Record<string, Direction> = {
      ArrowLeft: 'left',
      ArrowRight: 'right',
      ArrowUp: 'up',
      ArrowDown: 'down',
    }
    function onKey(e: KeyboardEvent) {
      const dir = keys[e.key]
      if (!dir) return
      e.preventDefault()
      if (!blocked) setState((s) => applyMove(s, dir))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [blocked])

  function onPointerDown(e: React.PointerEvent) {
    start.current = { x: e.clientX, y: e.clientY }
  }

  function onPointerUp(e: React.PointerEvent) {
    const s = start.current
    start.current = null
    if (!s || blocked) return
    const dx = e.clientX - s.x
    const dy = e.clientY - s.y
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) return
    const dir: Direction = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'
    setState((s2) => applyMove(s2, dir))
  }

  function restart() {
    setState(freshGame())
    setKeepGoing(false)
  }

  return (
    <section className="flex flex-col items-center gap-5">
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight">2048</h1>
        <p className="mt-1 text-sm text-slate-400">Glisse le doigt pour déplacer les tuiles. Fais fusionner les nombres identiques.</p>
      </div>

      <div className="grid w-full max-w-sm grid-cols-2 gap-3">
        <div className="rounded-2xl border border-slate-800 bg-slate-800/50 p-3 text-center">
          <p className="text-xs uppercase tracking-wider text-slate-400">Score</p>
          <p className="text-2xl font-bold tabular-nums">{state.score}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-800/50 p-3 text-center">
          <p className="text-xs uppercase tracking-wider text-slate-400">Record</p>
          <p className="text-2xl font-bold tabular-nums">{best}</p>
        </div>
      </div>

      <div
        className="relative w-full max-w-sm touch-none select-none"
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (start.current = null)}
      >
        <Board2048 board={state.board} />

        {(won || over) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-2xl bg-slate-950/80 backdrop-blur-sm">
            <p className="text-2xl font-bold">{won ? 'Tu as atteint 2048 !' : 'Plus aucun coup possible'}</p>
            <p className="text-slate-300">Score : {state.score}</p>
            {won ? (
              <button type="button" onClick={() => setKeepGoing(true)} className="rounded-xl bg-white px-5 py-3 font-semibold text-slate-900">
                Continuer
              </button>
            ) : null}
            <button type="button" onClick={restart} className="rounded-xl border border-slate-600 px-5 py-3 font-semibold">
              Nouvelle partie
            </button>
          </div>
        )}
      </div>

      {!(won || over) && (
        <button type="button" onClick={restart} className="w-full max-w-sm rounded-xl bg-white py-3.5 font-semibold text-slate-900 shadow-lg active:scale-[0.98]">
          Nouvelle partie
        </button>
      )}
    </section>
  )
}

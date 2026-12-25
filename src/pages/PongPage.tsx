import { useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { AI_ROW, BALL, H, PADDLE_H, PADDLE_W, PLAYER_ROW, W, createPong, stepPong, type PongState } from '../games/pong/pongLogic'
import { readHigh, saveHigh } from '../utils/score'

const WIN_SCORE = 5

function draw(canvas: HTMLCanvasElement | null, s: PongState) {
  const ctx = canvas?.getContext('2d')
  if (!ctx) return
  ctx.fillStyle = '#0f172a'
  ctx.fillRect(0, 0, W, H)
  ctx.setLineDash([8, 8])
  ctx.strokeStyle = 'rgba(255,255,255,0.15)'
  ctx.beginPath()
  ctx.moveTo(0, H / 2)
  ctx.lineTo(W, H / 2)
  ctx.stroke()
  ctx.setLineDash([])
  ctx.fillStyle = '#f87171'
  ctx.fillRect(s.ai - PADDLE_W / 2, AI_ROW, PADDLE_W, PADDLE_H)
  ctx.fillStyle = '#60a5fa'
  ctx.fillRect(s.player - PADDLE_W / 2, PLAYER_ROW, PADDLE_W, PADDLE_H)
  ctx.fillStyle = '#facc15'
  ctx.beginPath()
  ctx.arc(s.ball.x, s.ball.y, BALL / 2, 0, Math.PI * 2)
  ctx.fill()
}

export default function PongPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const game = useRef<PongState>(createPong())
  const target = useRef(W / 2)
  const [status, setStatus] = useState<'idle' | 'playing' | 'over'>('idle')
  const [scores, setScores] = useState({ player: 0, ai: 0 })
  const [winner, setWinner] = useState<'player' | 'ai' | null>(null)
  const [wins, setWins] = useState(() => readHigh('pong'))

  useEffect(() => {
    draw(canvasRef.current, game.current)
  }, [])

  useEffect(() => {
    if (status !== 'playing') return
    let raf = 0
    let last = performance.now()
    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.033)
      last = now
      const result = stepPong(game.current, dt, target.current)
      game.current = result.state
      draw(canvasRef.current, game.current)
      if (result.goal) {
        const { playerScore, aiScore } = result.state
        setScores({ player: playerScore, ai: aiScore })
        if (playerScore >= WIN_SCORE || aiScore >= WIN_SCORE) {
          const won = playerScore >= WIN_SCORE ? 'player' : 'ai'
          setWinner(won)
          if (won === 'player') setWins(saveHigh('pong', readHigh('pong') + 1))
          setStatus('over')
          return
        }
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [status])

  function moveTo(e: ReactPointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    target.current = ((e.clientX - rect.left) / rect.width) * W
  }

  function newMatch() {
    game.current = createPong()
    setScores({ player: 0, ai: 0 })
    setWinner(null)
    setStatus('playing')
  }

  return (
    <section className="flex flex-col items-center gap-5">
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight">Pong</h1>
        <p className="mt-1 text-sm text-slate-400">Glisse ta raquette en bas pour renvoyer la balle. Premier à {WIN_SCORE} points.</p>
      </div>

      <div className="flex w-full max-w-sm justify-between text-sm">
        <span className="text-red-400">Ordinateur : <strong className="text-lg tabular-nums">{scores.ai}</strong></span>
        <span className="text-slate-400">Victoires : <strong className="text-white">{wins}</strong></span>
        <span className="text-blue-400">Toi : <strong className="text-lg tabular-nums">{scores.player}</strong></span>
      </div>

      <div className="relative w-full max-w-sm">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="w-full touch-none rounded-2xl ring-1 ring-white/10"
          style={{ aspectRatio: `${W} / ${H}` }}
          onPointerMove={moveTo}
          onPointerDown={moveTo}
        />
        {status !== 'playing' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-2xl bg-slate-950/70 backdrop-blur-sm">
            <p className="text-xl font-bold">
              {status === 'over' ? (winner === 'player' ? 'Tu as gagné !' : 'L’ordinateur gagne') : 'Prêt ?'}
            </p>
            <button type="button" onClick={newMatch} className="rounded-xl bg-white px-6 py-3 font-semibold text-slate-900 active:scale-95">
              {status === 'over' ? 'Rejouer' : 'Jouer'}
            </button>
          </div>
        )}
      </div>

      {status === 'playing' && (
        <button type="button" onClick={() => setStatus('idle')} className="w-full max-w-sm rounded-xl border border-slate-700 py-3 font-semibold active:scale-[0.98]">
          Pause
        </button>
      )}
    </section>
  )
}

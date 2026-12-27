import { useEffect, useRef, useState } from 'react'
import { FREQUENCIES, extendSequence, isCorrectSoFar, isRoundComplete } from '../games/simon/simonLogic'
import { readHigh, saveHigh } from '../utils/score'

const PAD_STYLE = ['bg-green-500', 'bg-red-500', 'bg-yellow-400', 'bg-blue-500']
const PAD_LIT = ['bg-green-300', 'bg-red-300', 'bg-yellow-200', 'bg-blue-300']
const POSITIONS = ['rounded-tl-3xl', 'rounded-tr-3xl', 'rounded-bl-3xl', 'rounded-br-3xl']

let audio: AudioContext | null = null
function tone(pad: number) {
  try {
    if (!audio) audio = new AudioContext()
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    osc.type = 'triangle'
    osc.frequency.value = FREQUENCIES[pad]
    gain.gain.setValueAtTime(0.15, audio.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.35)
    osc.connect(gain).connect(audio.destination)
    osc.start()
    osc.stop(audio.currentTime + 0.35)
  } catch {
    // Audio indisponible : le jeu continue sans son.
  }
}

type Phase = 'idle' | 'showing' | 'input' | 'over'

export default function SimonPage() {
  const [sequence, setSequence] = useState<number[]>([])
  const [input, setInput] = useState<number[]>([])
  const [phase, setPhase] = useState<Phase>('idle')
  const [lit, setLit] = useState<number | null>(null)
  const [best, setBest] = useState(() => readHigh('simon'))
  const timers = useRef<number[]>([])

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), [])

  function later(ms: number, fn: () => void) {
    timers.current.push(window.setTimeout(fn, ms))
  }

  function playSequence(seq: number[]) {
    setPhase('showing')
    seq.forEach((pad, i) => {
      later(i * 700 + 300, () => {
        setLit(pad)
        tone(pad)
      })
      later(i * 700 + 600, () => setLit(null))
    })
    later(seq.length * 700 + 300, () => setPhase('input'))
  }

  function startGame() {
    timers.current.forEach((t) => window.clearTimeout(t))
    timers.current = []
    const next = extendSequence([])
    setSequence(next)
    setInput([])
    playSequence(next)
  }

  function nextRound() {
    const next = extendSequence(sequence)
    setSequence(next)
    setInput([])
    playSequence(next)
  }

  function press(pad: number) {
    if (phase !== 'input') return
    tone(pad)
    setLit(pad)
    later(180, () => setLit(null))
    const attempt = [...input, pad]
    if (!isCorrectSoFar(sequence, attempt)) {
      setPhase('over')
      setBest((b) => saveHigh('simon', Math.max(b, sequence.length - 1)))
      return
    }
    setInput(attempt)
    if (isRoundComplete(sequence, attempt)) {
      setPhase('showing')
      later(700, nextRound)
    }
  }

  const completed = Math.max(sequence.length - 1, 0)

  return (
    <section className="flex flex-col items-center gap-5">
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight">Simon</h1>
        <p className="mt-1 text-sm text-slate-400">Répète la séquence de couleurs. Elle s’allonge à chaque tour.</p>
      </div>

      <div className="flex w-full max-w-xs justify-between text-sm text-slate-400">
        <span>Tours : <strong className="text-white tabular-nums">{completed}</strong></span>
        <span>Record : <strong className="text-white tabular-nums">{best}</strong></span>
      </div>

      <div className="grid aspect-square w-full max-w-xs grid-cols-2 gap-2">
        {PAD_STYLE.map((style, pad) => (
          <button
            key={pad}
            type="button"
            onPointerDown={() => press(pad)}
            disabled={phase !== 'input'}
            aria-label={['Vert', 'Rouge', 'Jaune', 'Bleu'][pad]}
            className={`${POSITIONS[pad]} touch-manipulation transition-colors duration-100 ${lit === pad ? PAD_LIT[pad] : style} disabled:cursor-default`}
          />
        ))}
      </div>

      <p className="min-h-6 text-center text-sm" role="status">
        {phase === 'idle' && 'Appuie sur Commencer.'}
        {phase === 'showing' && 'Regarde bien…'}
        {phase === 'input' && 'À toi !'}
        {phase === 'over' && <span className="text-amber-300">Raté ! Tu as fait {completed} tour{completed > 1 ? 's' : ''}.</span>}
      </p>

      <button
        type="button"
        onClick={startGame}
        disabled={phase === 'showing'}
        className="w-full max-w-xs rounded-xl bg-white py-3 font-semibold text-slate-900 disabled:opacity-40"
      >
        {phase === 'idle' ? 'Commencer' : 'Recommencer'}
      </button>
    </section>
  )
}

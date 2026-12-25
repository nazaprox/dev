import { useState } from 'react'
import { pickWord, revealIndices, scramble } from '../games/anagramme/anagrammeLogic'

interface Round {
  word: string
  tiles: string[]
}

function newRound(previous?: string): Round {
  const word = pickWord(Math.random, previous)
  return { word, tiles: scramble(word) }
}

export default function AnagramPage() {
  const [round, setRound] = useState<Round>(() => newRound())
  const [answer, setAnswer] = useState<number[]>([])
  const [score, setScore] = useState(0)
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null)

  const pool = round.tiles.map((_, i) => i).filter((i) => !answer.includes(i))
  const guess = answer.map((i) => round.tiles[i]).join('')
  const solved = feedback?.ok === true

  function tapTile(index: number) {
    if (solved) return
    setAnswer((a) => [...a, index])
    setFeedback(null)
  }

  function removeAt(position: number) {
    if (solved) return
    setAnswer((a) => a.filter((_, k) => k !== position))
    setFeedback(null)
  }

  function validate() {
    if (solved || answer.length === 0) return
    if (guess === round.word) {
      setScore((s) => s + 1)
      setFeedback({ ok: true, text: `Bravo, ${round.word} !` })
    } else {
      setFeedback({ ok: false, text: 'Ce n’est pas le bon mot. Essaie encore.' })
    }
  }

  function pass() {
    setFeedback({ ok: false, text: `Le mot était : ${round.word}` })
    setAnswer(revealIndices(round.tiles, round.word))
    setTimeout(() => {
      setRound(newRound(round.word))
      setAnswer([])
      setFeedback(null)
    }, 1800)
  }

  function next() {
    setRound(newRound(round.word))
    setAnswer([])
    setFeedback(null)
  }

  function shuffleAgain() {
    setRound((r) => ({ ...r, tiles: scramble(r.word) }))
    setAnswer([])
    setFeedback(null)
  }

  return (
    <section className="flex flex-col items-center gap-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight">Anagrammes</h1>
        <p className="mt-1 text-sm text-slate-400">Remets les lettres dans le bon ordre pour former le mot.</p>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-800/50 px-6 py-3 text-center">
        <p className="text-xs uppercase tracking-wider text-slate-400">Mots trouvés</p>
        <p className="text-2xl font-bold tabular-nums">{score}</p>
      </div>

      <div className="flex min-h-14 w-full max-w-md flex-wrap justify-center gap-2 rounded-2xl border border-dashed border-slate-700 p-3">
        {answer.length === 0 && <span className="self-center text-sm text-slate-500">Touche les lettres dans l’ordre</span>}
        {answer.map((tile, position) => (
          <button
            key={position}
            type="button"
            onClick={() => removeAt(position)}
            aria-label={`Retirer la lettre ${round.tiles[tile]}`}
            className="h-12 w-12 rounded-xl bg-white text-xl font-bold text-slate-900 shadow active:scale-95"
          >
            {round.tiles[tile].toUpperCase()}
          </button>
        ))}
      </div>

      <div className="flex w-full max-w-md flex-wrap justify-center gap-2">
        {pool.map((i) => (
          <button
            key={i}
            type="button"
            onClick={() => tapTile(i)}
            aria-label={`Lettre ${round.tiles[i]}`}
            className="h-14 w-14 rounded-xl bg-indigo-500 text-xl font-bold text-white shadow-[inset_0_-4px_0_rgba(0,0,0,0.25)] active:scale-95"
          >
            {round.tiles[i].toUpperCase()}
          </button>
        ))}
      </div>

      <p className="min-h-6 text-center text-sm" role="status">
        {feedback && <span className={feedback.ok ? 'text-emerald-400' : 'text-amber-300'}>{feedback.text}</span>}
      </p>

      <div className="grid w-full max-w-md grid-cols-2 gap-2">
        {solved ? (
          <button type="button" onClick={next} className="col-span-2 rounded-xl bg-white py-3.5 font-semibold text-slate-900 active:scale-[0.98]">
            Mot suivant
          </button>
        ) : (
          <button type="button" onClick={validate} disabled={answer.length === 0} className="col-span-2 rounded-xl bg-white py-3.5 font-semibold text-slate-900 disabled:opacity-40 active:scale-[0.98]">
            Valider
          </button>
        )}
        <button type="button" onClick={() => setAnswer([])} disabled={answer.length === 0 || solved} className="rounded-xl border border-slate-700 py-3 font-semibold disabled:opacity-40">
          Effacer
        </button>
        <button type="button" onClick={shuffleAgain} disabled={solved} className="rounded-xl border border-slate-700 py-3 font-semibold disabled:opacity-40">
          Mélanger
        </button>
        <button type="button" onClick={pass} disabled={solved} className="col-span-2 rounded-xl border border-slate-700 py-3 font-semibold disabled:opacity-40">
          Passer
        </button>
      </div>
    </section>
  )
}

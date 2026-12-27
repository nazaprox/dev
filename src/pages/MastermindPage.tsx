import { useState } from 'react'
import { CODE_LENGTH, COLORS, MAX_TRIES, feedback, isWin, randomCode, type Code } from '../games/mastermind/mastermindLogic'

const SWATCH = ['bg-red-500', 'bg-blue-500', 'bg-green-500', 'bg-yellow-400', 'bg-orange-500', 'bg-violet-500']

interface Row {
  guess: Code
  black: number
  white: number
}

function newState() {
  return { secret: randomCode(), rows: [] as Row[], current: Array<number | null>(CODE_LENGTH).fill(null) }
}

export default function MastermindPage() {
  const [game, setGame] = useState(newState)
  const over = game.rows.length >= MAX_TRIES || game.rows.some((r) => isWin(r))
  const won = game.rows.some((r) => isWin(r))
  const complete = game.current.every((c): c is number => c !== null)

  function pick(color: number) {
    if (over) return
    const slot = game.current.indexOf(null)
    if (slot === -1) return
    setGame((g) => ({ ...g, current: g.current.map((c, i) => (i === slot ? color : c)) }))
  }

  function clear(slot: number) {
    if (over) return
    setGame((g) => ({ ...g, current: g.current.map((c, i) => (i === slot ? null : c)) }))
  }

  function submit() {
    if (!complete || over) return
    const guess = game.current as Code
    const fb = feedback(game.secret, guess)
    setGame((g) => ({ ...g, rows: [...g.rows, { guess, ...fb }], current: Array(CODE_LENGTH).fill(null) }))
  }

  return (
    <section className="flex flex-col items-center gap-5">
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight">Mastermind</h1>
        <p className="mt-1 text-sm text-slate-400">Trouve la combinaison secrète en {MAX_TRIES} essais maximum.</p>
      </div>

      <div className="flex w-full max-w-sm flex-col gap-2" aria-label="Essais">
        {game.rows.map((row, r) => (
          <div key={r} className="flex items-center justify-between gap-3 rounded-xl bg-slate-800/60 px-3 py-2">
            <span className="w-6 text-xs text-slate-500">{r + 1}</span>
            <div className="flex gap-2">
              {row.guess.map((c, i) => (
                <span key={i} className={`h-7 w-7 rounded-full ${SWATCH[c]}`} aria-label={COLORS[c]} />
              ))}
            </div>
            <div className="grid w-12 grid-cols-2 gap-0.5" aria-label={`${row.black} bien placé, ${row.white} mal placé`}>
              {Array.from({ length: CODE_LENGTH }, (_, i) => (
                <span
                  key={i}
                  className={`h-3 w-3 rounded-full ${i < row.black ? 'bg-white' : i < row.black + row.white ? 'bg-slate-500' : 'bg-slate-700'}`}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      {!over && (
        <div className="flex gap-3" aria-label="Combinaison en cours">
          {game.current.map((c, slot) => (
            <button
              key={slot}
              type="button"
              onClick={() => clear(slot)}
              aria-label={c === null ? `Emplacement ${slot + 1} vide` : `Emplacement ${slot + 1} : ${COLORS[c]}`}
              className={`h-12 w-12 rounded-full border-2 border-slate-600 ${c === null ? 'bg-slate-800' : SWATCH[c]}`}
            />
          ))}
        </div>
      )}

      {!over && (
        <div className="grid w-full max-w-sm grid-cols-6 gap-2">
          {COLORS.map((name, c) => (
            <button
              key={name}
              type="button"
              onClick={() => pick(c)}
              aria-label={`Couleur ${name}`}
              className={`h-11 rounded-xl ${SWATCH[c]} active:scale-95`}
            />
          ))}
        </div>
      )}

      <p className="min-h-6 text-center text-sm" role="status">
        {won && <span className="text-emerald-400">Bravo, trouvé en {game.rows.length} essai{game.rows.length > 1 ? 's' : ''} !</span>}
        {!won && over && (
          <span className="text-amber-300">
            Perdu. La combinaison était : {game.secret.map((c) => COLORS[c]).join(', ')}.
          </span>
        )}
      </p>

      <div className="flex w-full max-w-sm gap-2">
        <button
          type="button"
          onClick={submit}
          disabled={!complete || over}
          className="flex-1 rounded-xl bg-white py-3 font-semibold text-slate-900 disabled:opacity-40"
        >
          Valider
        </button>
        <button type="button" onClick={() => setGame(newState())} className="flex-1 rounded-xl border border-slate-700 py-3 font-semibold">
          Nouvelle partie
        </button>
      </div>
      <p className="text-xs text-slate-500">Noir : bonne couleur, bonne place. Gris : bonne couleur, mauvaise place.</p>
    </section>
  )
}

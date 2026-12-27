import { useEffect, useMemo, useState } from 'react'
import { CLUES, conflicts, isSolved, makePuzzle, peersOf, type Difficulty, type Grid } from '../games/sudoku/sudokuLogic'
import { useTimer } from '../hooks/useTimer'
import { formatTime } from '../utils/score'

const LEVELS: Difficulty[] = ['facile', 'moyen', 'difficile']

interface Game {
  puzzle: Grid
  solution: Grid
  values: Grid
  notes: number[]
  difficulty: Difficulty
}

function build(difficulty: Difficulty): Game {
  const { puzzle, solution } = makePuzzle(difficulty)
  return { puzzle, solution, values: [...puzzle], notes: Array(81).fill(0), difficulty }
}

export default function SudokuPage() {
  const [game, setGame] = useState<Game | null>(null)
  const [selected, setSelected] = useState<number | null>(null)
  const [notesMode, setNotesMode] = useState(false)
  const [checked, setChecked] = useState(false)
  const [difficulty, setDifficulty] = useState<Difficulty>('facile')
  const solved = game ? isSolved(game.values, game.solution) : false
  const { seconds, reset } = useTimer(!!game && !solved)
  const bad = useMemo(() => (game ? conflicts(game.values) : new Set<number>()), [game])
  const wrong = useMemo(() => {
    if (!game || !checked) return new Set<number>()
    return new Set(game.values.flatMap((v, i) => (v !== 0 && v !== game.solution[i] ? [i] : [])))
  }, [game, checked])

  // Génération du premier puzzle au chargement.
  useEffect(() => {
    const id = window.setTimeout(() => setGame(build('facile')), 0)
    return () => window.clearTimeout(id)
  }, [])

  function newGame(level: Difficulty) {
    setDifficulty(level)
    setGame(build(level))
    setSelected(null)
    setChecked(false)
    reset()
  }

  function place(value: number) {
    if (!game || selected === null || game.puzzle[selected] !== 0 || solved) return
    setGame((g) => {
      if (!g) return g
      if (notesMode && value !== 0 && g.values[selected] === 0) {
        const notes = [...g.notes]
        notes[selected] ^= 1 << (value - 1)
        return { ...g, notes }
      }
      const values = [...g.values]
      const notes = [...g.notes]
      values[selected] = value
      notes[selected] = 0
      if (value !== 0) {
        // Retire ce chiffre des notes des cases voisines.
        for (const p of peersOf(selected)) notes[p] &= ~(1 << (value - 1))
      }
      return { ...g, values, notes }
    })
    setChecked(false)
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key >= '1' && e.key <= '9') place(Number(e.key))
      else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') place(0)
      else if (e.key.startsWith('Arrow') && selected !== null) {
        const r = Math.floor(selected / 9)
        const c = selected % 9
        const next = e.key === 'ArrowUp' ? [r - 1, c] : e.key === 'ArrowDown' ? [r + 1, c] : e.key === 'ArrowLeft' ? [r, c - 1] : [r, c + 1]
        if (next[0] >= 0 && next[0] < 9 && next[1] >= 0 && next[1] < 9) setSelected(next[0] * 9 + next[1])
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const difficultyLabel = (d: Difficulty) => `${d} (${CLUES[d]} indices)`

  return (
    <section className="flex flex-col items-center gap-4">
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight">Sudoku</h1>
        <p className="mt-1 text-sm text-slate-400">Chaque ligne, colonne et bloc de 3×3 contient les chiffres de 1 à 9.</p>
      </div>

      <div className="flex flex-wrap justify-center gap-2" role="radiogroup" aria-label="Difficulté">
        {LEVELS.map((level) => (
          <button
            key={level}
            type="button"
            role="radio"
            aria-checked={difficulty === level}
            onClick={() => newGame(level)}
            className={`rounded-full px-3.5 py-1.5 text-sm font-semibold capitalize ${difficulty === level ? 'bg-white text-slate-900' : 'bg-slate-800 text-slate-300'}`}
            title={difficultyLabel(level)}
          >
            {level}
          </button>
        ))}
      </div>

      <div className="flex w-full max-w-md justify-between text-sm text-slate-400">
        <span>Temps : <strong className="font-mono text-white">{formatTime(seconds * 1000)}</strong></span>
        <span>Erreurs visibles : <strong className="text-white">{checked ? wrong.size : '—'}</strong></span>
      </div>

      {game ? (
        <div
          className="grid w-full max-w-md select-none grid-cols-9 overflow-hidden rounded-xl border-2 border-slate-500 bg-slate-800"
          role="grid"
          aria-label="Grille de sudoku"
        >
          {game.values.map((value, i) => {
            const given = game.puzzle[i] !== 0
            const row = Math.floor(i / 9)
            const col = i % 9
            const inSelection = selected !== null && (Math.floor(selected / 9) === row || selected % 9 === col || peersOf(selected).includes(i))
            const isSelected = selected === i
            const thickRight = col === 2 || col === 5
            const thickBottom = row === 2 || row === 5
            return (
              <button
                key={i}
                type="button"
                onClick={() => setSelected(i)}
                aria-label={`Case ligne ${row + 1} colonne ${col + 1}${value ? `, valeur ${value}` : ', vide'}`}
                className={`relative flex aspect-square items-center justify-center border-slate-600 text-base font-semibold sm:text-lg ${
                  thickRight ? 'border-r-2' : 'border-r'
                } ${thickBottom ? 'border-b-2' : 'border-b'} ${
                  isSelected ? 'bg-blue-500/50' : inSelection ? 'bg-slate-700' : 'bg-slate-900'
                } ${bad.has(i) ? 'text-red-400' : given ? 'text-white' : 'text-blue-300'} ${wrong.has(i) ? 'bg-red-900/50' : ''}`}
              >
                {value !== 0 ? (
                  value
                ) : (
                  <span className="grid grid-cols-3 gap-px text-[9px] leading-none text-slate-400">
                    {Array.from({ length: 9 }, (_, n) => (
                      <span key={n}>{game.notes[i] & (1 << n) ? n + 1 : ''}</span>
                    ))}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      ) : (
        <p className="text-slate-400">Génération d’une grille…</p>
      )}

      <div className="grid w-full max-w-md grid-cols-9 gap-1">
        {Array.from({ length: 9 }, (_, k) => k + 1).map((n) => (
          <button key={n} type="button" onClick={() => place(n)} className="rounded-lg bg-slate-800 py-3 font-semibold active:scale-95">
            {n}
          </button>
        ))}
      </div>

      <div className="flex w-full max-w-md gap-2">
        <button
          type="button"
          onClick={() => setNotesMode((m) => !m)}
          aria-pressed={notesMode}
          className={`flex-1 rounded-xl py-3 font-semibold ${notesMode ? 'bg-amber-300 text-slate-900' : 'border border-slate-700'}`}
        >
          Notes : {notesMode ? 'oui' : 'non'}
        </button>
        <button type="button" onClick={() => place(0)} className="flex-1 rounded-xl border border-slate-700 py-3 font-semibold">
          Effacer
        </button>
        <button
          type="button"
          onClick={() => setChecked(true)}
          disabled={!game || solved}
          className="flex-1 rounded-xl border border-slate-700 py-3 font-semibold disabled:opacity-40"
        >
          Vérifier
        </button>
      </div>

      <p className="min-h-6 text-center text-emerald-400" role="status">
        {solved && `Bravo, grille résolue en ${formatTime(seconds * 1000)} !`}
      </p>

      <button type="button" onClick={() => newGame(difficulty)} className="w-full max-w-md rounded-xl bg-white py-3 font-semibold text-slate-900">
        Nouvelle grille
      </button>
    </section>
  )
}

import { useState } from 'react'
import Cube3D from '../games/rubik3x3/Cube3D'
import { FACES, randomScramble } from '../games/rubik3x3/cubeLogic'
import { applyMove, createCube, isCubeSolved } from '../games/rubik3x3/cubeState'

export default function CubePage() {
  const [cube, setCube] = useState(createCube)
  const [scramble, setScramble] = useState<string[]>([])
  const [moves, setMoves] = useState(0)
  const solved = scramble.length > 0 && isCubeSolved(cube)

  function start(sequence: string[]) {
    setCube(sequence.reduce(applyMove, createCube()))
    setScramble(sequence)
    setMoves(0)
  }

  function play(move: string) {
    setCube((c) => applyMove(c, move))
    setMoves((m) => m + 1)
  }

  return (
    <section className="flex flex-col items-center gap-4">
      <h1 className="text-3xl font-bold tracking-tight">Rubik’s Cube</h1>
      <p className="text-sm text-slate-400">Coups : <strong className="text-white">{moves}</strong></p>
      <Cube3D cube={cube} />
      <p className="min-h-6 text-center text-sm" role="status">
        {solved ? (
          <span className="text-emerald-400">Bravo, résolu en {moves} coups !</span>
        ) : (
          <span className="font-mono text-slate-400">{scramble.join(' ')}</span>
        )}
      </p>
      <div className="grid w-full max-w-md grid-cols-6 gap-2">
        {['', "'"].flatMap((modifier) =>
          FACES.map((face) => (
            <button
              key={face + modifier}
              type="button"
              onClick={() => play(face + modifier)}
              className="touch-manipulation rounded-xl bg-slate-800 py-3 font-semibold active:scale-95"
            >
              {face + modifier}
            </button>
          )),
        )}
      </div>
      <div className="flex w-full max-w-md gap-3">
        <button type="button" onClick={() => start(randomScramble())} className="flex-1 rounded-xl bg-white px-4 py-3 font-semibold text-slate-900 active:scale-[0.98]">
          Mélanger
        </button>
        <button type="button" onClick={() => start([])} className="flex-1 rounded-xl border border-slate-700 px-4 py-3 font-semibold active:scale-[0.98]">
          Réinitialiser
        </button>
      </div>
    </section>
  )
}

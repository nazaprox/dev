import { useState } from 'react'
import Cube3D from '../games/rubik3x3/Cube3D'
import { randomScramble } from '../games/rubik3x3/cubeLogic'

export default function CubePage() {
  const [scramble, setScramble] = useState<string[]>([])

  return (
    <section className="flex flex-col items-center gap-6">
      <h1 className="text-2xl font-bold tracking-tight">Rubik’s Cube 3x3</h1>
      <Cube3D />
      <p className="min-h-6 text-center font-mono text-sm text-slate-400">
        {scramble.join(' ')}
      </p>
      <div className="flex w-full max-w-md gap-3">
        <button
          onClick={() => setScramble(randomScramble())}
          className="flex-1 rounded-lg bg-white px-4 py-3 font-medium text-slate-900 active:scale-[0.98]"
        >
          Mélanger
        </button>
        <button
          disabled
          className="flex-1 rounded-lg border border-slate-700 px-4 py-3 font-medium text-slate-500"
        >
          Résoudre
        </button>
      </div>
    </section>
  )
}

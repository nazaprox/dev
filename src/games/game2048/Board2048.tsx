import type { Board } from './logic2048'

function tileColor(value: number): string {
  const hue = (Math.log2(value) * 42) % 360
  return `hsl(${hue} 70% 55%)`
}

export default function Board2048({ board }: { board: Board }) {
  return (
    <div className="grid w-full max-w-sm grid-cols-4 gap-2 rounded-2xl bg-slate-800 p-2.5 shadow-2xl ring-1 ring-white/5">
      {board.map((value, index) => (
        <div
          key={index}
          className="flex aspect-square items-center justify-center rounded-xl bg-slate-900/60 font-bold text-white"
          style={{
            backgroundColor: value ? tileColor(value) : undefined,
            fontSize: value >= 1000 ? '1.1rem' : value >= 100 ? '1.4rem' : '1.7rem',
          }}
        >
          {value || ''}
        </div>
      ))}
    </div>
  )
}

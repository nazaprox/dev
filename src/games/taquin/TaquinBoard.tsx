import type { Board } from './taquinLogic'

interface TaquinBoardProps {
  board: Board
  size: number
  onTileClick: (index: number) => void
}

// Teintes réparties du rouge au violet, comme les couleurs du cube.
export function tileColor(value: number, total: number): string {
  const hue = Math.round(((value - 1) * 300) / Math.max(total - 2, 1))
  return `hsl(${hue} 72% 52%)`
}

function tileFontSize(size: number): string {
  if (size <= 4) return '1.5rem'
  if (size <= 5) return '1.25rem'
  return '1rem'
}

export default function TaquinBoard({ board, size, onTileClick }: TaquinBoardProps) {
  return (
    <div className="w-full max-w-md rounded-3xl bg-slate-800/70 p-3 shadow-2xl ring-1 ring-white/5">
      <div
        className="grid touch-manipulation gap-1.5 sm:gap-2"
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      >
        {board.map((value, index) =>
          value === 0 ? (
            <div
              key="blank"
              className="aspect-square rounded-2xl bg-slate-950/70 shadow-[inset_0_2px_8px_rgba(0,0,0,0.6)]"
            />
          ) : (
            <button
              key={value}
              type="button"
              onClick={() => onTileClick(index)}
              aria-label={`Tuile ${value}`}
              className="aspect-square rounded-2xl font-bold text-white shadow-[inset_0_-4px_0_rgba(0,0,0,0.25),0_4px_10px_rgba(0,0,0,0.35)] transition-transform duration-150 hover:brightness-110 active:scale-95"
              style={{
                backgroundColor: tileColor(value, board.length),
                fontSize: tileFontSize(size),
              }}
            >
              {value}
            </button>
          ),
        )}
      </div>
    </div>
  )
}

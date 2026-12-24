import type { Board } from './taquinLogic'

interface TaquinBoardProps {
  board: Board
  size: number
  onTileClick: (index: number) => void
}

// Même logique de couleurs que le cube : chaque tuile a sa teinte, du rouge au violet.
export function tileColor(value: number, total: number): string {
  const hue = Math.round(((value - 1) * 300) / (total - 2))
  return `hsl(${hue} 72% 52%)`
}

export default function TaquinBoard({ board, size, onTileClick }: TaquinBoardProps) {
  return (
    <div
      className="grid w-full max-w-sm touch-manipulation gap-2 rounded-2xl bg-slate-800 p-3"
      style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
    >
      {board.map((value, index) =>
        value === 0 ? (
          <div key="blank" className="aspect-square rounded-xl bg-slate-900/70" />
        ) : (
          <button
            key={value}
            type="button"
            onClick={() => onTileClick(index)}
            aria-label={`Tuile ${value}`}
            className="aspect-square rounded-xl text-2xl font-bold text-white shadow-md transition-transform duration-150 active:scale-95"
            style={{ backgroundColor: tileColor(value, board.length) }}
          >
            {value}
          </button>
        ),
      )}
    </div>
  )
}

import type { CourseReportSummary, LearnerFilter } from '@/api/reports'
import { cn } from '@/lib/utils'

const tiles = [
  { key: 'passedCount', label: 'Zaliczyło', filter: 'Passed', dot: 'bg-emerald-600', active: 'border-emerald-600/50 bg-emerald-50' },
  { key: 'failedCount', label: 'Nie zaliczyło testu', filter: 'Failed', dot: 'bg-red-500', active: 'border-red-500/50 bg-red-50' },
  { key: 'inProgressCount', label: 'W trakcie', filter: 'Active', dot: 'bg-amber-400', active: 'border-amber-500/50 bg-amber-50' },
  { key: 'notStartedCount', label: 'Nie rozpoczęło', filter: 'NotStarted', dot: 'bg-muted-foreground/35', active: 'border-foreground/30 bg-muted' },
] as const satisfies readonly { key: keyof CourseReportSummary; label: string; filter: LearnerFilter; dot: string; active: string }[]

type Props = {
  summary: CourseReportSummary
  filter: LearnerFilter
  onFilterChange: (filter: LearnerFilter) => void
}

/**
 * Liczba i udział osób w każdym statusie. Kliknięcie kafelka filtruje tabelę poniżej
 * (np. „Nie rozpoczęło” → lista osób do przypomnienia o szkoleniu); ponowne kliknięcie zdejmuje filtr.
 */
export function StatusTiles({ summary, filter, onFilterChange }: Props) {
  const total = summary.assignedCount

  return (
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
      {tiles.map((tile) => {
        const count = summary[tile.key]
        const selected = filter === tile.filter
        return (
          <button
            key={tile.key}
            type="button"
            aria-pressed={selected}
            onClick={() => onFilterChange(selected ? 'All' : tile.filter)}
            title={selected ? 'Pokaż wszystkich' : `Pokaż tylko: ${tile.label.toLowerCase()}`}
            className={cn(
              'rounded-lg border p-3 text-left transition-colors hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
              selected && tile.active,
            )}
          >
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className={cn('size-2 shrink-0 rounded-full', tile.dot)} />
              {tile.label}
            </span>
            <span className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-semibold tabular-nums">{count}</span>
              <span className="text-xs text-muted-foreground tabular-nums">
                {total ? `${Math.round((count / total) * 100)}%` : '—'}
              </span>
            </span>
          </button>
        )
      })}
    </div>
  )
}

import type { CourseReportSummary } from '@/api/reports'

const segments = [
  { key: 'passedCount', label: 'Zaliczyło', className: 'bg-emerald-600' },
  { key: 'failedCount', label: 'Nie zaliczyło testu', className: 'bg-red-500' },
  { key: 'inProgressCount', label: 'W trakcie', className: 'bg-amber-400' },
  { key: 'notStartedCount', label: 'Nie rozpoczęło', className: 'bg-muted-foreground/35' },
] as const

/** Pasek udziału statusów kursantów w kursie z legendą liczbową. */
export function StatusBar({ summary, showLegend = true }: { summary: CourseReportSummary; showLegend?: boolean }) {
  const total = summary.assignedCount
  if (total === 0) return <span className="text-sm text-muted-foreground">Brak przypisanych osób</span>

  return (
    <div className="space-y-1.5">
      <div className="flex h-2.5 overflow-hidden rounded-full bg-muted" role="img" aria-label={segments.map((s) => `${s.label}: ${summary[s.key]}`).join(', ')}>
        {segments.map((s) =>
          summary[s.key] > 0 ? <div key={s.key} className={s.className} style={{ width: `${(summary[s.key] / total) * 100}%` }} /> : null,
        )}
      </div>
      {showLegend && (
      <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
        {segments.map((s) => (
          <span key={s.key} className="flex items-center gap-1">
            <span className={`size-2 rounded-full ${s.className}`} />
            {s.label}: <span className="font-medium text-foreground tabular-nums">{summary[s.key]}</span>
          </span>
        ))}
      </div>
      )}
    </div>
  )
}

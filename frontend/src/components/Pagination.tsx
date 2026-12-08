import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { forms, plural } from '@/lib/plural'

type Props = {
  page: number
  totalPages: number
  totalCount: number
  onPageChange: (page: number) => void
  /** Odmiana nazwy elementów, np. forms.person. */
  noun?: readonly [string, string, string]
}

/** Nawigacja między stronami listy z informacją o liczbie wyników. */
export function Pagination({ page, totalPages, totalCount, onPageChange, noun = forms.result }: Props) {
  return (
    <nav aria-label="Stronicowanie" className="mt-3 flex flex-col items-center justify-between gap-2 text-sm sm:flex-row">
      <span className="text-muted-foreground">{plural(totalCount, noun)}</span>
      {totalPages > 1 && (
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
            <ChevronLeftIcon />
            Poprzednia
          </Button>
          <span className="tabular-nums" aria-current="page">
            Strona {page} z {totalPages}
          </span>
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
            Następna
            <ChevronRightIcon />
          </Button>
        </div>
      )}
    </nav>
  )
}

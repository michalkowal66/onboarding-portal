import type { User } from '@/api/types'
import { useUserAttempts } from '@/api/reports'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { CertificateButton } from '@/features/learner/CertificateButton'
import { formatPercent } from '@/features/learner/courseStatus'
import { formatDateTime } from '@/lib/format'

/** Pełna historia podejść pracownika (data, kurs, wynik) – zamiast papierowych list obecności. */
export function UserAttemptsDialog({ user, onOpenChange }: { user?: User; onOpenChange: (open: boolean) => void }) {
  const attempts = useUserAttempts(user?.id)

  return (
    <Dialog open={!!user} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Historia wyników</DialogTitle>
          <DialogDescription>
            {user?.firstName} {user?.lastName} · {user?.email}
          </DialogDescription>
        </DialogHeader>
        {!attempts.data ? (
          <Skeleton className="h-32 w-full" />
        ) : attempts.data.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Ta osoba nie rozwiązała jeszcze żadnego testu.</p>
        ) : (
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="hidden sm:table-cell">Data</TableHead>
                  <TableHead>Kurs</TableHead>
                  <TableHead className="text-right">Wynik</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-0">
                    <span className="sr-only">Zaświadczenie</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {attempts.data.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="hidden whitespace-nowrap sm:table-cell">{formatDateTime(a.submittedAt)}</TableCell>
                    <TableCell className="whitespace-normal sm:whitespace-nowrap">
                      {a.courseTitle}
                      <span className="block text-xs text-muted-foreground sm:hidden">{formatDateTime(a.submittedAt)}</span>
                      {a.autoSubmitted && <span className="block text-xs text-amber-700">wysłany po upływie czasu</span>}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatPercent(a.scorePercent)}{' '}
                      <span className="hidden text-xs text-muted-foreground sm:inline">
                        ({a.correctCount}/{a.totalCount})
                      </span>
                    </TableCell>
                    <TableCell>
                      {a.passed ? (
                        <Badge variant="outline" className="border-emerald-600/30 bg-emerald-50 text-emerald-800">
                          Zaliczony
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="border-red-600/30 bg-red-50 text-red-800">
                          Niezaliczony
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>{a.passed && <CertificateButton attemptId={a.id} variant="outline" compact iconOnlyOnMobile />}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

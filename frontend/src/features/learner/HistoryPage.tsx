import { HistoryIcon } from 'lucide-react'
import { Link } from 'react-router'
import { useAttemptHistory } from '@/api/attempts'
import { PageHeader } from '@/components/layout/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDateTime } from '@/lib/format'
import { usePageTitle } from '@/hooks/use-page-title'
import { CertificateButton } from './CertificateButton'
import { formatPercent } from './courseStatus'

export function HistoryPage() {
  usePageTitle('Historia wyników')
  const history = useAttemptHistory()

  return (
    <>
      <PageHeader title="Historia wyników" description="Wszystkie Twoje podejścia do testów." />

      {history.isPending && <Skeleton className="h-48 rounded-xl" />}
      {history.isError && <p className="text-sm text-destructive">Nie udało się pobrać historii.</p>}

      {history.data?.length === 0 && (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
          <HistoryIcon className="size-8" />
          Nie rozwiązano jeszcze żadnego testu.
        </div>
      )}

      {!!history.data?.length && (
        <div className="rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="hidden sm:table-cell">Data</TableHead>
                <TableHead>Kurs</TableHead>
                <TableHead className="text-right">Wynik</TableHead>
                <TableHead className="hidden text-right sm:table-cell">Poprawne</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-0">
                  <span className="sr-only">Zaświadczenie</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {history.data.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="hidden whitespace-nowrap sm:table-cell">
                    <Link to={`/podejscia/${item.id}/wynik`} className="hover:underline">
                      {formatDateTime(item.submittedAt)}
                    </Link>
                  </TableCell>
                  <TableCell className="whitespace-normal sm:whitespace-nowrap">
                    {item.courseTitle}
                    <Link to={`/podejscia/${item.id}/wynik`} className="block text-xs text-muted-foreground hover:underline sm:hidden">
                      {formatDateTime(item.submittedAt)}
                    </Link>
                    {item.autoSubmitted && <span className="block text-xs text-amber-700">wysłany po upływie czasu</span>}
                  </TableCell>
                  <TableCell className="text-right font-medium tabular-nums">{formatPercent(item.scorePercent)}</TableCell>
                  <TableCell className="hidden text-right tabular-nums sm:table-cell">
                    {item.correctCount}/{item.totalCount}
                  </TableCell>
                  <TableCell>
                    {item.passed ? (
                      <Badge variant="outline" className="border-emerald-600/30 bg-emerald-50 text-emerald-800">
                        Zaliczony
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="border-red-600/30 bg-red-50 text-red-800">
                        Niezaliczony
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>{item.passed && <CertificateButton attemptId={item.id} variant="outline" compact iconOnlyOnMobile />}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  )
}

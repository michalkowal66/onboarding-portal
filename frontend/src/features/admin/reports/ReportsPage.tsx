import { BarChart3Icon, DownloadIcon, SearchIcon } from 'lucide-react'
import { Link } from 'react-router'
import { type CourseReportSummary, coursesReportCsvUrl, useCoursesReport } from '@/api/reports'
import { PageHeader } from '@/components/layout/PageHeader'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatPercent } from '@/features/learner/courseStatus'
import { useListParams } from '@/hooks/use-list-params'
import { cn } from '@/lib/utils'
import { usePageTitle } from '@/hooks/use-page-title'
import { StatusBar } from './StatusBar'

export function ReportsPage() {
  usePageTitle('Raporty')
  const report = useCoursesReport()
  const { values, update } = useListParams(['szukaj'] as const)
  const term = values.szukaj.trim().toLocaleLowerCase('pl')
  const visible = report.data?.filter((c) => !term || c.title.toLocaleLowerCase('pl').includes(term))
  const totals = report.data?.reduce(
    (acc, c) => ({
      assigned: acc.assigned + c.assignedCount,
      passed: acc.passed + c.passedCount,
      pending: acc.pending + c.assignedCount - c.passedCount,
      attempts: acc.attempts + c.attemptCount,
    }),
    { assigned: 0, passed: 0, pending: 0, attempts: 0 },
  )

  return (
    <>
      <PageHeader
        title="Raporty"
        description="Kto zaliczył szkolenia, kto jeszcze nie i jakie są średnie wyniki."
        actions={
          <a href={coursesReportCsvUrl} download className={buttonVariants({ variant: 'outline' })}>
            <DownloadIcon />
            Eksport CSV
          </a>
        }
      />

      {report.isPending && <Skeleton className="h-64 rounded-xl" />}
      {report.isError && <p className="text-sm text-destructive">Nie udało się pobrać raportu.</p>}

      {totals && (
        <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Przypisania kursów" value={totals.assigned} />
          <StatCard label="Zaliczone" value={totals.passed} tone="text-emerald-700" />
          <StatCard label="Do zaliczenia" value={totals.pending} tone="text-amber-700" />
          <StatCard label="Podejścia do testów" value={totals.attempts} />
        </div>
      )}

      {report.data?.length === 0 && (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
          <BarChart3Icon className="size-8" />
          Brak kursów do raportowania.
        </div>
      )}

      {!!report.data?.length && (
        <div className="relative mb-4">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Szukaj kursu…"
            className="pl-8"
            value={values.szukaj}
            onChange={(e) => update({ szukaj: e.target.value })}
            aria-label="Szukaj kursu w raporcie"
          />
        </div>
      )}

      {!!report.data?.length && (
        <div className="rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Kurs</TableHead>
                <TableHead className="sm:min-w-48">Status kursantów</TableHead>
                <TableHead className="hidden text-right sm:table-cell">Zdawalność</TableHead>
                <TableHead className="hidden text-right md:table-cell">Średni wynik</TableHead>
                <TableHead className="hidden text-right lg:table-cell">Podejścia</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                    Brak kursów spełniających kryteria wyszukiwania.
                  </TableCell>
                </TableRow>
              )}
              {visible?.map((c) => (
                <CourseRow key={c.courseId} course={c} />
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  )
}

function CourseRow({ course: c }: { course: CourseReportSummary }) {
  return (
    <TableRow>
      <TableCell>
        <Link to={`/admin/raporty/${c.courseId}`} className="font-medium hover:underline">
          {c.title}
        </Link>
        {!c.isPublished && (
          <Badge variant="outline" className="ml-2">
            Szkic
          </Badge>
        )}
        <div className="text-xs text-muted-foreground">
          {c.assignedCount} przypisanych
          <span className="sm:hidden"> · zdawalność {c.assignedCount ? `${c.passRatePercent}%` : '—'}</span>
        </div>
      </TableCell>
      <TableCell>
        <StatusBar summary={c} />
      </TableCell>
      <TableCell className="hidden text-right font-medium tabular-nums sm:table-cell">{c.assignedCount ? `${c.passRatePercent}%` : '—'}</TableCell>
      <TableCell className="hidden text-right tabular-nums md:table-cell">
        {c.averageScorePercent !== null ? formatPercent(c.averageScorePercent) : '—'}
      </TableCell>
      <TableCell className="hidden text-right tabular-nums lg:table-cell">{c.attemptCount}</TableCell>
    </TableRow>
  )
}

function StatCard({ label, value, tone }: { label: string; value: number; tone?: string }) {
  return (
    <Card size="sm">
      <CardContent>
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className={cn('mt-1 text-3xl font-semibold tabular-nums', tone)}>{value}</p>
      </CardContent>
    </Card>
  )
}

import { ArrowLeftIcon, DownloadIcon, SearchIcon, UsersIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { ApiError } from '@/api/client'
import type { CourseStatus } from '@/api/learning'
import { courseReportCsvUrl, type LearnerFilter, useCourseReport } from '@/api/reports'
import { PageHeader } from '@/components/layout/PageHeader'
import { Pagination } from '@/components/Pagination'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { CertificateButton } from '@/features/learner/CertificateButton'
import { CourseStatusBadge } from '@/features/learner/CourseStatusBadge'
import { courseStatusLabels, formatPercent } from '@/features/learner/courseStatus'
import { useDebouncedValue } from '@/hooks/use-debounced-value'
import { useListParams } from '@/hooks/use-list-params'
import { formatDate, formatDateTime } from '@/lib/format'
import { forms, plural } from '@/lib/plural'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { usePageTitle } from '@/hooks/use-page-title'
import { StatusBar } from './StatusBar'
import { StatusTiles } from './StatusTiles'

const filterItems: { value: LearnerFilter; label: string }[] = [
  { value: 'All', label: 'Wszyscy' },
  { value: 'Pending', label: 'Jeszcze nie zaliczyli' },
  { value: 'Active', label: 'W trakcie lub czeka na test' },
  ...(Object.entries(courseStatusLabels) as [CourseStatus, string][]).map(([value, label]) => ({ value, label })),
  { value: 'Former', label: 'Wypisani z kursu' },
]

export function CourseReportPage() {
  const courseId = Number(useParams().courseId)
  const { page, values, setPage, update } = useListParams(['szukaj', 'status'] as const)
  const filter = (values.status || 'All') as LearnerFilter
  const [search, setSearch] = useState(values.szukaj)
  const debouncedSearch = useDebouncedValue(search.trim())
  useEffect(() => {
    if (debouncedSearch !== values.szukaj) update({ szukaj: debouncedSearch })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch])
  const report = useCourseReport(courseId, { search: values.szukaj || undefined, filter, page })
  usePageTitle(report.data ? `Raport: ${report.data.summary.title}` : 'Raport kursu')

  if (report.error instanceof ApiError && report.error.status === 404) return <NotFoundPage />

  const learners = report.data?.learners.items
  const s = report.data?.summary

  return (
    <>
      <Link to="/admin/raporty" className={buttonVariants({ variant: 'ghost', size: 'sm', className: '-ml-2 mb-2' })}>
        <ArrowLeftIcon />
        Raporty
      </Link>

      {!s ? (
        <Skeleton className="h-96 rounded-xl" />
      ) : (
        <>
          <PageHeader
            title={s.title}
            description={
              s.formerLearnerCount > 0
                ? 'Status szkolenia każdej przypisanej osoby oraz historia podejść osób wypisanych z kursu.'
                : 'Status szkolenia każdej przypisanej osoby.'
            }
            actions={
              <a href={courseReportCsvUrl(courseId)} download className={buttonVariants({ variant: 'outline' })}>
                <DownloadIcon />
                Eksport CSV
              </a>
            }
          />

          <div className="mb-6 grid gap-4 md:grid-cols-3">
            <Card size="sm" className="md:col-span-2">
              <CardHeader>
                <CardTitle className="text-sm font-medium">Status kursantów ({s.assignedCount})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <StatusBar summary={s} showLegend={false} />
                <StatusTiles summary={s} filter={filter} onFilterChange={(f) => update({ status: f === 'All' ? '' : f })} />
              </CardContent>
            </Card>
            <Card size="sm">
              <CardHeader>
                <CardTitle className="text-sm font-medium">Wyniki</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1 text-sm">
                <p>
                  Zdawalność: <strong className="tabular-nums">{s.assignedCount ? `${s.passRatePercent}%` : '—'}</strong>
                </p>
                <p>
                  Średni wynik podejść:{' '}
                  <strong className="tabular-nums">{s.averageScorePercent !== null ? formatPercent(s.averageScorePercent) : '—'}</strong>
                </p>
                <p>
                  Średni najlepszy wynik:{' '}
                  <strong className="tabular-nums">{s.averageBestScorePercent !== null ? formatPercent(s.averageBestScorePercent) : '—'}</strong>
                </p>
                <p className="text-muted-foreground">
                  Podejść łącznie: {s.attemptCount}
                  {s.formerAttemptCount > 0 && (
                    <>
                      {' '}
                      (w tym {plural(s.formerAttemptCount, forms.attempt)}{' '}
                      {s.formerLearnerCount === 1 ? 'osoby wypisanej' : 'osób wypisanych'} z kursu)
                    </>
                  )}
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="mb-3 flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Szukaj po imieniu, nazwisku lub e-mailu…"
                className="pl-8"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Szukaj kursantów"
              />
            </div>
            <Select items={filterItems} value={filter} onValueChange={(v) => update({ status: !v || v === 'All' ? '' : v })}>
              <SelectTrigger className="w-full sm:w-56" aria-label="Filtr statusu">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {filterItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-xl border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Kursant</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="hidden min-w-32 md:table-cell">Postęp</TableHead>
                  <TableHead className="hidden text-right sm:table-cell">Najlepszy wynik</TableHead>
                  <TableHead className="hidden text-right lg:table-cell">Podejścia</TableHead>
                  <TableHead className="hidden lg:table-cell">Zaliczono / ostatnie podejście</TableHead>
                  <TableHead className="w-0">
                    <span className="sr-only">Zaświadczenie</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {learners?.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                      <UsersIcon className="mx-auto mb-2 size-6" />
                      Brak osób spełniających kryteria.
                    </TableCell>
                  </TableRow>
                )}
                {learners?.map((l) => (
                  <TableRow key={l.userId} className={l.isActive && l.isAssigned ? undefined : 'text-muted-foreground'}>
                    <TableCell className="whitespace-normal sm:whitespace-nowrap">
                      <div className="font-medium">
                        {l.lastName} {l.firstName}
                      </div>
                      <div className="text-xs break-all text-muted-foreground sm:break-normal">
                        {l.email}
                        {!l.isActive && ' · konto nieaktywne'}
                      </div>
                    </TableCell>
                    <TableCell>
                      <CourseStatusBadge status={l.status} />
                      {!l.isAssigned && (
                        <Badge variant="outline" className="mt-1 block w-fit text-muted-foreground" title="Kurs został odpięty – historia podejść pozostaje">
                          Wypisany(-a) z kursu
                        </Badge>
                      )}
                      {l.openAttemptStartedAt && (
                        <div className="mt-1 text-xs text-amber-700">test rozpoczęty {formatDateTime(l.openAttemptStartedAt)}</div>
                      )}
                      {l.bestScorePercent !== null && (
                        <div className="mt-1 text-xs text-muted-foreground tabular-nums sm:hidden">
                          najlepszy wynik: {formatPercent(l.bestScorePercent)}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <div className="flex items-center gap-2">
                        <Progress value={l.progressPercent} className="w-20" aria-label={`Postęp ${l.progressPercent}%`} />
                        <span className="text-xs tabular-nums">{l.progressPercent}%</span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden text-right tabular-nums sm:table-cell">
                      {l.bestScorePercent !== null ? formatPercent(l.bestScorePercent) : '—'}
                    </TableCell>
                    <TableCell className="hidden text-right tabular-nums lg:table-cell">{l.attemptCount}</TableCell>
                    <TableCell className="hidden text-sm lg:table-cell">
                      {l.passedAt ? (
                        <span className="text-emerald-700">{formatDate(l.passedAt)}</span>
                      ) : l.lastAttemptAt ? (
                        <span className="text-muted-foreground">{formatDateTime(l.lastAttemptAt)}</span>
                      ) : (
                        '—'
                      )}
                    </TableCell>
                    <TableCell>{l.passedAttemptId && <CertificateButton attemptId={l.passedAttemptId} variant="outline" compact iconOnlyOnMobile />}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          {report.data && (
            <Pagination
              page={report.data.learners.page}
              totalPages={report.data.learners.totalPages}
              totalCount={report.data.learners.totalCount}
              onPageChange={setPage}
              noun={forms.person}
            />
          )}
        </>
      )}
    </>
  )
}

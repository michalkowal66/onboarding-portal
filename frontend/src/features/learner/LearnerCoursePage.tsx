import { ArrowLeftIcon, CheckCircle2Icon, CircleIcon, ClockIcon, LockIcon, PlayIcon, RotateCcwIcon, TrophyIcon } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { useAttemptHistory, useStartAttempt } from '@/api/attempts'
import { ApiError } from '@/api/client'
import { type MyCourse, type MyModuleSummary, useMyCourse } from '@/api/learning'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { forms, plural } from '@/lib/plural'
import { usePageTitle } from '@/hooks/use-page-title'
import { CertificateButton } from './CertificateButton'
import { CourseProgress } from './CourseProgress'
import { CourseStatusBadge } from './CourseStatusBadge'
import { formatPercent } from './courseStatus'

export function LearnerCoursePage() {
  const courseId = Number(useParams().courseId)
  const detail = useMyCourse(courseId)
  usePageTitle(detail.data?.course.title)

  if (detail.error instanceof ApiError && detail.error.status === 404) return <NotFoundPage />

  return (
    <>
      <Link to="/moje-kursy" className={buttonVariants({ variant: 'ghost', size: 'sm', className: '-ml-2 mb-2' })}>
        <ArrowLeftIcon />
        Moje kursy
      </Link>

      {!detail.data ? (
        <Skeleton className="h-96 rounded-xl" />
      ) : (
        <>
          <PageHeader
            title={detail.data.course.title}
            description={detail.data.course.description || undefined}
            actions={<CourseStatusBadge status={detail.data.course.status} />}
          />
          <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
            <div className="space-y-4">
              <CourseProgress percent={detail.data.course.progressPercent} label="Postęp kursu" />
              <ModuleList courseId={courseId} modules={detail.data.modules} />
            </div>
            <TestCard course={detail.data.course} />
          </div>
        </>
      )}
    </>
  )
}

function ModuleList({ courseId, modules }: { courseId: number; modules: MyModuleSummary[] }) {
  const nextModuleId = modules.find((m) => !m.completed && !m.locked)?.id

  return (
    <ol className="divide-y rounded-xl border">
      {modules.map((module, index) => {
        const content = (
          <>
            <span className="flex size-8 shrink-0 items-center justify-center">
              {module.completed ? (
                <CheckCircle2Icon className="size-6 text-emerald-600" aria-label="Ukończony" />
              ) : module.locked ? (
                <LockIcon className="size-5 text-muted-foreground" aria-label="Zablokowany" />
              ) : (
                <CircleIcon className="size-6 text-muted-foreground" aria-label="Do przeczytania" />
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs text-muted-foreground">Moduł {index + 1}</span>
              <span className="block font-medium">{module.title}</span>
            </span>
            {module.id === nextModuleId && <span className={buttonVariants({ size: 'sm' })}>{index === 0 ? 'Zacznij' : 'Dalej'}</span>}
          </>
        )

        return (
          <li key={module.id}>
            {module.locked ? (
              <div className="flex items-center gap-3 p-4 opacity-60" title="Ukończ poprzednie moduły, aby odblokować">
                {content}
              </div>
            ) : (
              <Link
                to={`/kursy/${courseId}/moduly/${module.id}`}
                className={cn('flex items-center gap-3 p-4 transition-colors hover:bg-muted/50', module.id === nextModuleId && 'bg-muted/30')}
              >
                {content}
              </Link>
            )}
          </li>
        )
      })}
    </ol>
  )
}

function TestCard({ course }: { course: MyCourse }) {
  const unlocked = course.completedModules >= course.moduleCount
  const start = useStartAttempt()
  const navigate = useNavigate()
  const history = useAttemptHistory(course.id)
  const passedAttempt = history.data?.find((h) => h.passed)

  const startTest = () =>
    start.mutate(course.id, {
      onSuccess: ({ attemptId }) => navigate(`/testy/${attemptId}`),
      onError: (error) => toast.error(error instanceof ApiError ? error.message : 'Nie udało się rozpocząć testu.'),
    })

  return (
    <Card className="h-fit">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrophyIcon className="size-5" />
          Test końcowy
        </CardTitle>
        <CardDescription>
          {plural(course.questionCount, forms.question)} · zaliczenie od {course.passThresholdPercent}%
          {course.timeLimitMinutes && (
            <span className="ml-1 inline-flex items-center gap-1">
              · <ClockIcon className="size-3.5" /> {course.timeLimitMinutes} min
            </span>
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        {course.status === 'Passed' ? (
          <>
            <p className="flex items-center gap-2 font-medium text-emerald-700">
              <CheckCircle2Icon className="size-4" />
              Test zaliczony
              {course.bestScorePercent !== null && <> z wynikiem {formatPercent(course.bestScorePercent)}</>}
            </p>
            {passedAttempt && <CertificateButton attemptId={passedAttempt.id} className="w-full" />}
          </>
        ) : !unlocked ? (
          <p className="flex items-start gap-2 text-muted-foreground">
            <LockIcon className="mt-0.5 size-4 shrink-0" />
            Ukończ wszystkie moduły ({course.completedModules}/{course.moduleCount}), aby odblokować test.
          </p>
        ) : (
          <>
            <p className="text-muted-foreground">
              {course.openAttemptId
                ? 'Masz rozpoczęte podejście – Twoje odpowiedzi zostały zapisane.'
                : course.status === 'Failed'
                  ? `Do zaliczenia potrzebujesz co najmniej ${course.passThresholdPercent}%. Możesz podejść ponownie.`
                  : 'Materiał ukończony – możesz przystąpić do testu.'}
            </p>
            <Button className="w-full" onClick={startTest} disabled={start.isPending}>
              {course.openAttemptId ? <PlayIcon /> : course.status === 'Failed' ? <RotateCcwIcon /> : <PlayIcon />}
              {course.openAttemptId ? 'Wróć do testu' : course.status === 'Failed' ? 'Podejdź ponownie' : 'Rozpocznij test'}
            </Button>
          </>
        )}

        {!!history.data?.length && (
          <div className="space-y-2 border-t pt-4">
            <p className="font-medium">Twoje podejścia</p>
            <ul className="space-y-1">
              {history.data.map((h) => (
                <li key={h.id}>
                  <Link to={`/podejscia/${h.id}/wynik`} className="flex justify-between gap-2 rounded px-1 py-0.5 hover:bg-muted/50">
                    <span className="text-muted-foreground">{formatDateTime(h.submittedAt)}</span>
                    <span className={cn('font-medium tabular-nums', h.passed ? 'text-emerald-700' : 'text-red-700')}>
                      {formatPercent(h.scorePercent)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

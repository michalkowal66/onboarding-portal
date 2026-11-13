import { ArrowLeftIcon, CheckCircle2Icon, CircleIcon, ClockIcon, LockIcon, TrophyIcon } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { ApiError } from '@/api/client'
import { type MyCourse, type MyModuleSummary, useMyCourse } from '@/api/learning'
import { PageHeader } from '@/components/layout/PageHeader'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { CourseProgress } from './CourseProgress'
import { CourseStatusBadge } from './CourseStatusBadge'
import { formatPercent } from './courseStatus'
import { forms, plural } from '@/lib/plural'

export function LearnerCoursePage() {
  const courseId = Number(useParams().courseId)
  const detail = useMyCourse(courseId)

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
      <CardContent className="space-y-3 text-sm">
        {!unlocked ? (
          <p className="flex items-start gap-2 text-muted-foreground">
            <LockIcon className="mt-0.5 size-4 shrink-0" />
            Ukończ wszystkie moduły ({course.completedModules}/{course.moduleCount}), aby odblokować test.
          </p>
        ) : (
          <p className="text-muted-foreground">Materiał ukończony – test jest odblokowany.</p>
        )}
        {course.attemptCount > 0 && (
          <p>
            Podejścia: <strong>{course.attemptCount}</strong>
            {course.bestScorePercent !== null && (
              <>
                {' '}
                · najlepszy wynik: <strong>{formatPercent(course.bestScorePercent)}</strong>
              </>
            )}
          </p>
        )}
      </CardContent>
    </Card>
  )
}

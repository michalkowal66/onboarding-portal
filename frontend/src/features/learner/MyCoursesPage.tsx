import { BookOpenIcon, ClockIcon, FileQuestionIcon, LayersIcon } from 'lucide-react'
import { Link } from 'react-router'
import { type MyCourse, useMyCourses } from '@/api/learning'
import { PageHeader } from '@/components/layout/PageHeader'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { forms, plural } from '@/lib/plural'
import { usePageTitle } from '@/hooks/use-page-title'
import { CourseProgress } from './CourseProgress'
import { CourseStatusBadge } from './CourseStatusBadge'

export function MyCoursesPage() {
  usePageTitle('Moje kursy')
  const courses = useMyCourses()

  return (
    <>
      <PageHeader title="Moje kursy" description="Kursy przypisane przez dział kadr. Przejdź materiał po kolei, a na końcu rozwiąż test." />

      {courses.isPending && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-56 rounded-xl" />
          ))}
        </div>
      )}

      {courses.isError && <p className="text-sm text-destructive">Nie udało się pobrać kursów.</p>}

      {courses.data?.length === 0 && (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
          <BookOpenIcon className="size-8" />
          Nie masz jeszcze przypisanych kursów. Skontaktuj się z działem kadr.
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {courses.data?.map((course) => (
          <MyCourseCard key={course.id} course={course} />
        ))}
      </div>
    </>
  )
}

function actionLabel(course: MyCourse) {
  switch (course.status) {
    case 'NotStarted':
      return 'Rozpocznij kurs'
    case 'InProgress':
      return 'Kontynuuj'
    case 'ReadyForTest':
      return 'Przejdź do testu'
    case 'Failed':
      return 'Podejdź ponownie'
    case 'Passed':
      return 'Zobacz kurs'
  }
}

function MyCourseCard({ course }: { course: MyCourse }) {
  return (
    <Card className="flex flex-col">
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="leading-snug">{course.title}</CardTitle>
          <CourseStatusBadge status={course.status} className="shrink-0" />
        </div>
        {course.description && <CardDescription className="line-clamp-2">{course.description}</CardDescription>}
      </CardHeader>
      <CardContent className="mt-auto space-y-4">
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <LayersIcon className="size-4" /> {course.completedModules}/{plural(course.moduleCount, forms.module)}
          </span>
          <span className="flex items-center gap-1.5">
            <FileQuestionIcon className="size-4" /> {plural(course.questionCount, forms.question)}
          </span>
          {course.timeLimitMinutes && (
            <span className="flex items-center gap-1.5">
              <ClockIcon className="size-4" /> {course.timeLimitMinutes} min
            </span>
          )}
        </div>
        <CourseProgress percent={course.progressPercent} />
      </CardContent>
      <CardFooter>
        <Link
          to={`/kursy/${course.id}`}
          className={buttonVariants({ variant: course.status === 'Passed' ? 'outline' : 'default', className: 'w-full' })}
        >
          {actionLabel(course)}
        </Link>
      </CardFooter>
    </Card>
  )
}

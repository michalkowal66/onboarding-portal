import { ArrowLeftIcon, EyeIcon, EyeOffIcon } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { ApiError } from '@/api/client'
import { type CourseSettings, useCourse, useUpdateCourse } from '@/api/courses'
import { PageHeader } from '@/components/layout/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { forms, plural } from '@/lib/plural'
import { usePageTitle } from '@/hooks/use-page-title'
import { ModulesTab } from './ModulesTab'
import { QuestionsTab } from './QuestionsTab'
import { SettingsTab } from './SettingsTab'

const tabs = ['ustawienia', 'moduly', 'pytania'] as const
type Tab = (typeof tabs)[number]

export function CourseEditorPage() {
  const courseId = Number(useParams().courseId)
  const course = useCourse(courseId)
  usePageTitle(course.data?.course.title)
  const [searchParams, setSearchParams] = useSearchParams()
  const tabParam = searchParams.get('zakladka') as Tab | null
  const tab: Tab = tabParam && tabs.includes(tabParam) ? tabParam : 'moduly'

  if (course.error instanceof ApiError && course.error.status === 404) return <NotFoundPage />

  return (
    <>
      <Link to="/admin/kursy" className={buttonVariants({ variant: 'ghost', size: 'sm', className: '-ml-2 mb-2' })}>
        <ArrowLeftIcon />
        Wszystkie kursy
      </Link>

      {!course.data ? (
        <Skeleton className="h-64 rounded-xl" />
      ) : (
        <>
          <PageHeader
            title={course.data.course.title}
            description={
              <span className="flex flex-wrap items-center gap-2">
                {course.data.course.isPublished ? (
                  <Badge className="bg-emerald-600 text-white">Opublikowany</Badge>
                ) : (
                  <Badge variant="outline">Szkic – niewidoczny dla kursantów</Badge>
                )}
                <span>
                  {plural(course.data.modules.length, forms.module)} · {plural(course.data.questions.length, forms.question)} · próg {course.data.course.passThresholdPercent}%
                  {course.data.course.timeLimitMinutes ? ` · ${course.data.course.timeLimitMinutes} min` : ''}
                </span>
              </span>
            }
            actions={<PublishButton course={course.data.course} />}
          />

          <Tabs value={tab} onValueChange={(value) => setSearchParams({ zakladka: value as Tab }, { replace: true })}>
            <TabsList className="mb-4">
              <TabsTrigger value="moduly">Moduły ({course.data.modules.length})</TabsTrigger>
              <TabsTrigger value="pytania">Pytania ({course.data.questions.length})</TabsTrigger>
              <TabsTrigger value="ustawienia">Ustawienia</TabsTrigger>
            </TabsList>
            <TabsContent value="moduly">
              <ModulesTab courseId={courseId} modules={course.data.modules} />
            </TabsContent>
            <TabsContent value="pytania">
              <QuestionsTab courseId={courseId} questions={course.data.questions} />
            </TabsContent>
            <TabsContent value="ustawienia">
              <SettingsTab course={course.data.course} />
            </TabsContent>
          </Tabs>
        </>
      )}
    </>
  )
}

function PublishButton({ course }: { course: CourseSettings }) {
  const updateCourse = useUpdateCourse()

  const toggle = () => {
    const { hasAttempts: _h, createdAt: _c, ...settings } = course
    updateCourse.mutate(
      { ...settings, isPublished: !course.isPublished },
      {
        onSuccess: (updated) =>
          toast.success(updated.isPublished ? 'Kurs został opublikowany.' : 'Cofnięto publikację kursu.'),
        onError: (error) => toast.error(error instanceof ApiError ? error.message : 'Nie udało się zmienić publikacji.'),
      },
    )
  }

  return course.isPublished ? (
    <Button variant="outline" onClick={toggle} disabled={updateCourse.isPending}>
      <EyeOffIcon />
      Cofnij publikację
    </Button>
  ) : (
    <Button onClick={toggle} disabled={updateCourse.isPending}>
      <EyeIcon />
      Opublikuj
    </Button>
  )
}

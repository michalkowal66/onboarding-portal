import { zodResolver } from '@hookform/resolvers/zod'
import { BookOpenIcon, FileQuestionIcon, LayersIcon, PlusIcon, UsersIcon } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { useCourses, useCreateCourse } from '@/api/courses'
import { PageHeader } from '@/components/layout/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { applyApiErrors } from '@/lib/forms'
import { type CourseSettingsValues, courseSettingsSchema } from '@/lib/schemas/courses'
import { forms, plural } from '@/lib/plural'
import { usePageTitle } from '@/hooks/use-page-title'
import { CourseSettingsFields } from './CourseSettingsFields'
import { courseSettingsFieldNames, defaultCourseSettings, toCourseSettingsInput } from './courseSettings'

export function CoursesPage() {
  usePageTitle('Kursy')
  const courses = useCourses()
  const [createOpen, setCreateOpen] = useState(false)

  return (
    <>
      <PageHeader
        title="Kursy"
        description="Materiały szkoleniowe i testy. Nowy kurs jest szkicem, dopóki go nie opublikujesz."
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <PlusIcon />
            Nowy kurs
          </Button>
        }
      />

      {courses.isPending && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-40 rounded-xl" />
          ))}
        </div>
      )}

      {courses.isError && <p className="text-sm text-destructive">Nie udało się pobrać listy kursów.</p>}

      {courses.data?.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
          <BookOpenIcon className="size-8" />
          Nie ma jeszcze żadnych kursów.
          <Button variant="outline" onClick={() => setCreateOpen(true)}>
            Utwórz pierwszy kurs
          </Button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {courses.data?.map((course) => (
          <Link key={course.id} to={`/admin/kursy/${course.id}`} className="group rounded-xl focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
            <Card className="h-full transition-colors group-hover:border-foreground/20 group-hover:bg-muted/30">
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="leading-snug">{course.title}</CardTitle>
                  {course.isPublished ? (
                    <Badge className="shrink-0 bg-emerald-600 text-white">Opublikowany</Badge>
                  ) : (
                    <Badge variant="outline" className="shrink-0">
                      Szkic
                    </Badge>
                  )}
                </div>
                {course.description && <CardDescription className="line-clamp-2">{course.description}</CardDescription>}
              </CardHeader>
              <CardContent className="mt-auto flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <LayersIcon className="size-4" /> {plural(course.moduleCount, forms.module)}
                </span>
                <span className="flex items-center gap-1.5">
                  <FileQuestionIcon className="size-4" /> {plural(course.questionCount, forms.question)}
                </span>
                <span className="flex items-center gap-1.5">
                  <UsersIcon className="size-4" /> {plural(course.assignedCount, forms.person)}
                </span>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <CreateCourseDialog open={createOpen} onOpenChange={setCreateOpen} />
    </>
  )
}

function CreateCourseDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
        {open && <CreateCourseForm onCancel={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function CreateCourseForm({ onCancel }: { onCancel: () => void }) {
  const createCourse = useCreateCourse()
  const navigate = useNavigate()
  const form = useForm<CourseSettingsValues>({
    resolver: zodResolver(courseSettingsSchema),
    defaultValues: defaultCourseSettings,
  })

  const onSubmit = form.handleSubmit((values) =>
    createCourse.mutate(toCourseSettingsInput(values), {
      onSuccess: (course) => {
        toast.success('Utworzono kurs. Dodaj moduły z materiałem i pytania testowe.')
        navigate(`/admin/kursy/${course.id}?zakladka=moduly`)
      },
      onError: (error) => applyApiErrors(error, form.setError, courseSettingsFieldNames),
    }),
  )

  return (
    <form onSubmit={onSubmit} noValidate>
      <DialogHeader className="mb-4">
        <DialogTitle>Nowy kurs</DialogTitle>
        <DialogDescription>Ustawienia możesz zmienić później.</DialogDescription>
      </DialogHeader>
      <CourseSettingsFields control={form.control} />
      <DialogFooter className="mt-6">
        <Button type="button" variant="outline" onClick={onCancel}>
          Anuluj
        </Button>
        <Button type="submit" disabled={createCourse.isPending}>
          {createCourse.isPending ? 'Tworzenie…' : 'Utwórz kurs'}
        </Button>
      </DialogFooter>
    </form>
  )
}

import { zodResolver } from '@hookform/resolvers/zod'
import { BookOpenIcon, FileQuestionIcon, LayersIcon, PlusIcon, SearchIcon, UsersIcon } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { useCourses, useCreateCourse } from '@/api/courses'
import { PageHeader } from '@/components/layout/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { useListParams } from '@/hooks/use-list-params'
import { applyApiErrors } from '@/lib/forms'
import { type CourseSettingsValues, courseSettingsSchema } from '@/lib/schemas/courses'
import { forms, plural } from '@/lib/plural'
import { usePageTitle } from '@/hooks/use-page-title'
import { CourseSettingsFields } from './CourseSettingsFields'
import { courseSettingsFieldNames, defaultCourseSettings, toCourseSettingsInput } from './courseSettings'

type StatusFilter = 'all' | 'published' | 'draft'
const statusItems: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'Wszystkie kursy' },
  { value: 'published', label: 'Opublikowane' },
  { value: 'draft', label: 'Szkice' },
]

export function CoursesPage() {
  usePageTitle('Kursy')
  const courses = useCourses()
  const [createOpen, setCreateOpen] = useState(false)
  const { values, update } = useListParams(['szukaj', 'status'] as const)
  const status = (values.status || 'all') as StatusFilter
  const term = values.szukaj.trim().toLocaleLowerCase('pl')
  const visible = courses.data?.filter(
    (c) =>
      (status === 'all' || (status === 'published') === c.isPublished) &&
      (!term || c.title.toLocaleLowerCase('pl').includes(term) || c.description.toLocaleLowerCase('pl').includes(term)),
  )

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

      {!!courses.data?.length && (
        <div className="mb-4 flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Szukaj kursu po nazwie lub opisie…"
              className="pl-8"
              value={values.szukaj}
              onChange={(e) => update({ szukaj: e.target.value })}
              aria-label="Szukaj kursów"
            />
          </div>
          <Select items={statusItems} value={status} onValueChange={(v) => update({ status: !v || v === 'all' ? '' : v })}>
            <SelectTrigger className="w-full sm:w-48" aria-label="Filtr statusu kursu">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {statusItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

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

      {visible?.length === 0 && !!courses.data?.length && (
        <p className="py-10 text-center text-sm text-muted-foreground">Brak kursów spełniających kryteria wyszukiwania.</p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visible?.map((course) => (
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

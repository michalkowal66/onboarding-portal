import { zodResolver } from '@hookform/resolvers/zod'
import { Trash2Icon } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { ApiError } from '@/api/client'
import { type CourseSettings, useDeleteCourse, useUpdateCourse } from '@/api/courses'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { applyApiErrors } from '@/lib/forms'
import { type CourseSettingsValues, courseSettingsSchema } from '@/lib/schemas/courses'
import { CourseSettingsFields } from './CourseSettingsFields'
import { courseSettingsFieldNames, toCourseSettingsInput, toCourseSettingsValues } from './courseSettings'

export function SettingsTab({ course }: { course: CourseSettings }) {
  const updateCourse = useUpdateCourse()
  const form = useForm<CourseSettingsValues>({
    resolver: zodResolver(courseSettingsSchema),
    values: toCourseSettingsValues(course),
  })

  const onSubmit = form.handleSubmit((values) =>
    updateCourse.mutate(
      { id: course.id, isPublished: course.isPublished, ...toCourseSettingsInput(values) },
      {
        onSuccess: () => toast.success('Zapisano ustawienia kursu.'),
        onError: (error) => applyApiErrors(error, form.setError, courseSettingsFieldNames),
      },
    ),
  )

  return (
    <div className="grid gap-6 lg:max-w-2xl">
      <Card>
        <form onSubmit={onSubmit} noValidate>
          <CardHeader className="mb-4">
            <CardTitle>Ustawienia kursu</CardTitle>
            <CardDescription>Zmiany progu i limitu czasu dotyczą nowych podejść do testu.</CardDescription>
          </CardHeader>
          <CardContent>
            <CourseSettingsFields control={form.control} />
          </CardContent>
          <CardFooter className="mt-6 justify-end gap-2">
            <Button type="button" variant="outline" disabled={!form.formState.isDirty} onClick={() => form.reset()}>
              Przywróć
            </Button>
            <Button type="submit" disabled={updateCourse.isPending || !form.formState.isDirty}>
              {updateCourse.isPending ? 'Zapisywanie…' : 'Zapisz zmiany'}
            </Button>
          </CardFooter>
        </form>
      </Card>
      <DangerZone course={course} />
    </div>
  )
}

function DangerZone({ course }: { course: CourseSettings }) {
  const [open, setOpen] = useState(false)
  const deleteCourse = useDeleteCourse()
  const navigate = useNavigate()

  return (
    <Card className="border-destructive/30">
      <CardHeader>
        <CardTitle>Usunięcie kursu</CardTitle>
        <CardDescription>
          {course.hasAttempts
            ? 'Kurs ma zapisaną historię podejść do testu, więc nie można go usunąć. Aby ukryć go przed kursantami, cofnij publikację.'
            : 'Usuwa kurs wraz z modułami, załącznikami, pytaniami i przypisaniami. Tej operacji nie można cofnąć.'}
        </CardDescription>
      </CardHeader>
      <CardFooter className="mt-4">
        <Button variant="destructive" disabled={course.hasAttempts} onClick={() => setOpen(true)}>
          <Trash2Icon />
          Usuń kurs
        </Button>
      </CardFooter>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Usunąć kurs?"
        description={`Kurs „${course.title}” zostanie trwale usunięty.`}
        pending={deleteCourse.isPending}
        onConfirm={() =>
          deleteCourse.mutate(course.id, {
            onSuccess: () => {
              toast.success('Kurs został usunięty.')
              navigate('/admin/kursy', { replace: true })
            },
            onError: (error) => {
              setOpen(false)
              toast.error(error instanceof ApiError ? error.message : 'Nie udało się usunąć kursu.')
            },
          })
        }
      />
    </Card>
  )
}

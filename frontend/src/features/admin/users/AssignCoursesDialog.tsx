import { useState } from 'react'
import { toast } from 'sonner'
import { ApiError } from '@/api/client'
import type { User } from '@/api/types'
import { type UserAssignment, useSetUserAssignments, useUserAssignments } from '@/api/users'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { CourseChecklist } from './CourseChecklist'

type Props = { user?: User; onOpenChange: (open: boolean) => void }

export function AssignCoursesDialog({ user, onOpenChange }: Props) {
  const assignments = useUserAssignments(user?.id)

  return (
    <Dialog open={!!user} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Przypisane kursy</DialogTitle>
          <DialogDescription>
            {user?.firstName} {user?.lastName} zobaczy zaznaczone kursy po zalogowaniu. Odpięcie kursu nie usuwa historii wyników.
          </DialogDescription>
        </DialogHeader>
        {user && assignments.data ? (
          <AssignForm key={user.id} userId={user.id} assignments={assignments.data} onDone={() => onOpenChange(false)} />
        ) : (
          <Skeleton className="h-32 w-full" />
        )}
      </DialogContent>
    </Dialog>
  )
}

function AssignForm({ userId, assignments, onDone }: { userId: number; assignments: UserAssignment[]; onDone: () => void }) {
  const [selected, setSelected] = useState(() => assignments.filter((a) => a.assigned).map((a) => a.courseId))
  const setAssignments = useSetUserAssignments()

  const save = () =>
    setAssignments.mutate(
      { userId, courseIds: selected },
      {
        onSuccess: () => {
          toast.success('Zapisano przypisania kursów.')
          onDone()
        },
        onError: (error) => toast.error(error instanceof ApiError ? error.message : 'Nie udało się zapisać przypisań.'),
      },
    )

  return (
    <>
      <CourseChecklist
        courses={assignments.map((a) => ({ id: a.courseId, title: a.title, isPublished: a.isPublished }))}
        value={selected}
        onChange={setSelected}
      />
      <DialogFooter>
        <Button variant="outline" onClick={onDone}>
          Anuluj
        </Button>
        <Button onClick={save} disabled={setAssignments.isPending}>
          {setAssignments.isPending ? 'Zapisywanie…' : 'Zapisz'}
        </Button>
      </DialogFooter>
    </>
  )
}

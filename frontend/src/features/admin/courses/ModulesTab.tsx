import { zodResolver } from '@hookform/resolvers/zod'
import { LayersIcon, PaperclipIcon, PencilIcon, PlusIcon, Trash2Icon } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { ApiError } from '@/api/client'
import { type ModuleSummary, useCreateModule, useDeleteModule, useReorderModules } from '@/api/courses'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { TextField } from '@/components/form/TextField'
import { Button, buttonVariants } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { applyApiErrors } from '@/lib/forms'
import { z } from '@/lib/zod'
import { moduleSchema } from '@/lib/schemas/courses'
import { ReorderButtons } from './ReorderButtons'
import { moveId } from './reorder'
import { forms, plural } from '@/lib/plural'

export function ModulesTab({ courseId, modules }: { courseId: number; modules: ModuleSummary[] }) {
  const reorder = useReorderModules(courseId)
  const deleteModule = useDeleteModule()
  const [createOpen, setCreateOpen] = useState(false)
  const [toDelete, setToDelete] = useState<ModuleSummary>()
  const ids = modules.map((m) => m.id)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">Kursant przechodzi przez moduły w tej kolejności, a na końcu rozwiązuje test.</p>
        <Button onClick={() => setCreateOpen(true)}>
          <PlusIcon />
          Dodaj moduł
        </Button>
      </div>

      {modules.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
          <LayersIcon className="size-8" />
          Kurs nie ma jeszcze modułów z materiałem.
        </div>
      ) : (
        <ol className="divide-y rounded-xl border">
          {modules.map((module, index) => (
            <li key={module.id} className="flex items-center gap-3 p-3">
              <ReorderButtons
                index={index}
                count={modules.length}
                disabled={reorder.isPending}
                label={module.title}
                onMove={(dir) => reorder.mutate(moveId(ids, index, dir))}
              />
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium">{index + 1}</span>
              <div className="min-w-0 flex-1">
                <Link to={`/admin/kursy/${courseId}/moduly/${module.id}`} className="font-medium hover:underline">
                  {module.title}
                </Link>
                {module.attachmentCount > 0 && (
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <PaperclipIcon className="size-3" /> {plural(module.attachmentCount, forms.attachment)}
                  </div>
                )}
              </div>
              <Link
                to={`/admin/kursy/${courseId}/moduly/${module.id}`}
                className={buttonVariants({ variant: 'ghost', size: 'icon' })}
                aria-label={`Edytuj moduł: ${module.title}`}
              >
                <PencilIcon />
              </Link>
              <Button variant="ghost" size="icon" aria-label={`Usuń moduł: ${module.title}`} onClick={() => setToDelete(module)}>
                <Trash2Icon />
              </Button>
            </li>
          ))}
        </ol>
      )}

      <CreateModuleDialog courseId={courseId} open={createOpen} onOpenChange={setCreateOpen} />
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(open) => !open && setToDelete(undefined)}
        title="Usunąć moduł?"
        description={`Moduł „${toDelete?.title}” zostanie usunięty razem z załącznikami. Postęp kursantów w tym module również zniknie.`}
        pending={deleteModule.isPending}
        onConfirm={() =>
          toDelete &&
          deleteModule.mutate(toDelete.id, {
            onSuccess: () => toast.success('Moduł został usunięty.'),
            onError: (error) => toast.error(error instanceof ApiError ? error.message : 'Nie udało się usunąć modułu.'),
            onSettled: () => setToDelete(undefined),
          })
        }
      />
    </div>
  )
}

const createModuleSchema = moduleSchema.pick({ title: true })
type CreateModuleValues = z.infer<typeof createModuleSchema>

function CreateModuleDialog({ courseId, open, onOpenChange }: { courseId: number; open: boolean; onOpenChange: (open: boolean) => void }) {
  const createModule = useCreateModule(courseId)
  const navigate = useNavigate()
  const form = useForm<CreateModuleValues>({ resolver: zodResolver(createModuleSchema), defaultValues: { title: '' } })

  const onSubmit = form.handleSubmit((values) =>
    createModule.mutate(
      { title: values.title, contentMarkdown: '' },
      {
        onSuccess: (module) => {
          form.reset()
          navigate(`/admin/kursy/${courseId}/moduly/${module.id}`)
        },
        onError: (error) => applyApiErrors(error, form.setError, ['title']),
      },
    ),
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={onSubmit} noValidate>
          <DialogHeader className="mb-4">
            <DialogTitle>Nowy moduł</DialogTitle>
          </DialogHeader>
          <TextField control={form.control} name="title" label="Tytuł modułu" placeholder="np. Ewakuacja i pierwsza pomoc" autoFocus />
          <DialogFooter className="mt-6">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Anuluj
            </Button>
            <Button type="submit" disabled={createModule.isPending}>
              Utwórz i edytuj treść
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

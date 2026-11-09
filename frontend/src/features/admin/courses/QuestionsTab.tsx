import { CheckIcon, FileQuestionIcon, PencilIcon, PlusIcon, Trash2Icon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { ApiError } from '@/api/client'
import { type Question, questionTypeLabels, useCourse, useDeleteQuestion, useReorderQuestions } from '@/api/courses'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { QuestionFormDialog } from './QuestionFormDialog'
import { ReorderButtons } from './ReorderButtons'
import { moveId } from './reorder'

export function QuestionsTab({ courseId, questions }: { courseId: number; questions: Question[] }) {
  const hasAttempts = useCourse(courseId).data?.course.hasAttempts ?? false
  const reorder = useReorderQuestions(courseId)
  const deleteQuestion = useDeleteQuestion()
  const [formOpen, setFormOpen] = useState(false)
  const [edited, setEdited] = useState<Question>()
  const [toDelete, setToDelete] = useState<Question>()
  const ids = questions.map((q) => q.id)

  const openForm = (question?: Question) => {
    setEdited(question)
    setFormOpen(true)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">Test na końcu kursu obejmuje wszystkie poniższe pytania.</p>
        <Button onClick={() => openForm()}>
          <PlusIcon />
          Dodaj pytanie
        </Button>
      </div>

      {questions.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
          <FileQuestionIcon className="size-8" />
          Kurs nie ma jeszcze pytań testowych.
        </div>
      ) : (
        <ol className="space-y-3">
          {questions.map((question, index) => (
            <li key={question.id} className="flex gap-3 rounded-xl border p-4">
              <ReorderButtons
                index={index}
                count={questions.length}
                disabled={reorder.isPending}
                label={`pytanie ${index + 1}`}
                onMove={(dir) => reorder.mutate(moveId(ids, index, dir))}
              />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-muted-foreground">{index + 1}.</span>
                  <Badge variant="secondary">{questionTypeLabels[question.type]}</Badge>
                </div>
                <p className="font-medium whitespace-pre-line">{question.text}</p>
                <ul className="space-y-1 text-sm">
                  {question.options.map((option) => (
                    <li key={option.id} className={cn('flex items-start gap-2', option.isCorrect ? 'text-emerald-700' : 'text-muted-foreground')}>
                      <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center">
                        {option.isCorrect ? <CheckIcon className="size-4" aria-label="Poprawna" /> : '•'}
                      </span>
                      {option.text}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
                <Button variant="ghost" size="icon" aria-label={`Edytuj pytanie ${index + 1}`} onClick={() => openForm(question)}>
                  <PencilIcon />
                </Button>
                <Button variant="ghost" size="icon" aria-label={`Usuń pytanie ${index + 1}`} onClick={() => setToDelete(question)}>
                  <Trash2Icon />
                </Button>
              </div>
            </li>
          ))}
        </ol>
      )}

      <QuestionFormDialog courseId={courseId} open={formOpen} onOpenChange={setFormOpen} question={edited} hasAttempts={hasAttempts} />
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(open) => !open && setToDelete(undefined)}
        title="Usunąć pytanie?"
        description="Pytanie zniknie z testu. Jeśli kursanci już na nie odpowiadali, zostanie zarchiwizowane, a ich wyniki pozostaną bez zmian."
        pending={deleteQuestion.isPending}
        onConfirm={() =>
          toDelete &&
          deleteQuestion.mutate(toDelete.id, {
            onSuccess: () => toast.success('Pytanie zostało usunięte.'),
            onError: (error) => toast.error(error instanceof ApiError ? error.message : 'Nie udało się usunąć pytania.'),
            onSettled: () => setToDelete(undefined),
          })
        }
      />
    </div>
  )
}

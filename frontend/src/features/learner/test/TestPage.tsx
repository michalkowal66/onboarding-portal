import { SendIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Navigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { type Attempt, type AttemptQuestion, saveAnswer, useAttempt, useSubmitAttempt } from '@/api/attempts'
import { ApiError } from '@/api/client'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Progress } from '@/components/ui/progress'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Skeleton } from '@/components/ui/skeleton'
import { forms, plural } from '@/lib/plural'
import { cn } from '@/lib/utils'
import { NotFoundPage } from '@/pages/NotFoundPage'

export function TestPage() {
  const attemptId = useParams().attemptId!
  const attempt = useAttempt(attemptId)

  if (attempt.error instanceof ApiError && attempt.error.status === 404) return <NotFoundPage />
  if (!attempt.data) return <Skeleton className="mx-auto h-[70svh] max-w-3xl rounded-xl" />
  if (attempt.data.submittedAt) return <Navigate to={`/podejscia/${attemptId}/wynik`} replace />

  return <TestForm key={attempt.data.id} attempt={attempt.data} />
}

type Selections = Record<number, number[]>

function TestForm({ attempt }: { attempt: Attempt }) {
  const [selections, setSelections] = useState<Selections>(() =>
    Object.fromEntries(attempt.questions.map((q) => [q.id, q.selectedOptionIds])),
  )
  const [confirmOpen, setConfirmOpen] = useState(false)
  const submit = useSubmitAttempt(attempt.id)
  const saveTimers = useRef<Record<number, ReturnType<typeof setTimeout>>>({})

  // Przy wyjściu ze strony nie zostawiamy zaległych timerów autozapisu.
  useEffect(() => {
    const timers = saveTimers.current
    return () => Object.values(timers).forEach(clearTimeout)
  }, [])

  const answered = attempt.questions.filter((q) => (selections[q.id] ?? []).length > 0).length
  const total = attempt.questions.length

  const select = (question: AttemptQuestion, next: number[]) => {
    setSelections((prev) => ({ ...prev, [question.id]: next }))
    // Autozapis (z małym opóźnieniem) – odświeżenie strony nie gubi odpowiedzi.
    clearTimeout(saveTimers.current[question.id])
    saveTimers.current[question.id] = setTimeout(() => {
      saveAnswer(attempt.id, question.id, next).catch(() => {
        /* ostateczne odpowiedzi i tak trafiają w żądaniu wysłania testu */
      })
    }, 400)
  }

  const doSubmit = () => {
    Object.values(saveTimers.current).forEach(clearTimeout)
    submit.mutate(
      attempt.questions.map((q) => ({ questionId: q.id, selectedOptionIds: selections[q.id] ?? [] })),
      {
        onError: (error) => {
          setConfirmOpen(false)
          toast.error(error instanceof ApiError ? error.message : 'Nie udało się wysłać testu. Spróbuj ponownie.')
        },
      },
    )
  }

  if (submit.isSuccess) return <Navigate to={`/podejscia/${attempt.id}/wynik`} replace />

  return (
    <div className="mx-auto max-w-3xl">
      <header className="sticky top-0 z-10 -mx-4 mb-6 border-b bg-background/95 px-4 py-3 backdrop-blur md:-mx-8 md:px-8">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="truncate text-xs text-muted-foreground">Test końcowy</p>
            <h1 className="truncate font-semibold">{attempt.courseTitle}</h1>
          </div>
          <Button onClick={() => setConfirmOpen(true)} disabled={submit.isPending}>
            <SendIcon />
            Wyślij test
          </Button>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <Progress value={(answered / total) * 100} className="flex-1" aria-label="Postęp odpowiedzi" />
          <span className="shrink-0 text-xs text-muted-foreground">
            {answered}/{total}
          </span>
        </div>
      </header>

      <ol className="space-y-6">
        {attempt.questions.map((question, index) => (
          <QuestionCard
            key={question.id}
            index={index}
            question={question}
            selected={selections[question.id] ?? []}
            onChange={(next) => select(question, next)}
          />
        ))}
      </ol>

      <div className="mt-8 flex justify-end border-t pt-6">
        <Button size="lg" onClick={() => setConfirmOpen(true)} disabled={submit.isPending}>
          <SendIcon />
          Wyślij test
        </Button>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Wysłać test?"
        description={
          answered < total
            ? `Nie odpowiedziano na ${plural(total - answered, forms.question)}. Pytania bez odpowiedzi liczą się jako błędne. Po wysłaniu nie można zmienić odpowiedzi.`
            : 'Po wysłaniu nie można zmienić odpowiedzi. Wynik zobaczysz od razu.'
        }
        confirmLabel="Wyślij"
        destructive={false}
        pending={submit.isPending}
        onConfirm={doSubmit}
      />
    </div>
  )
}

type QuestionCardProps = {
  index: number
  question: AttemptQuestion
  selected: number[]
  onChange: (next: number[]) => void
}

function QuestionCard({ index, question, selected, onChange }: QuestionCardProps) {
  const single = question.type === 'SingleChoice'
  const headingId = `q-${question.id}`

  return (
    <li className="rounded-xl border p-4 md:p-6" aria-labelledby={headingId}>
      <p className="mb-1 text-xs text-muted-foreground">
        Pytanie {index + 1} · {single ? 'jedna poprawna odpowiedź' : 'zaznacz wszystkie poprawne odpowiedzi'}
      </p>
      <h2 id={headingId} className="mb-4 font-medium whitespace-pre-line">
        {question.text}
      </h2>

      {single ? (
        <RadioGroup
          value={selected[0] !== undefined ? String(selected[0]) : ''}
          onValueChange={(value) => onChange([Number(value)])}
          aria-labelledby={headingId}
          className="gap-2"
        >
          {question.options.map((option) => (
            <OptionRow key={option.id} checked={selected.includes(option.id)}>
              <RadioGroupItem value={String(option.id)} />
              <span>{option.text}</span>
            </OptionRow>
          ))}
        </RadioGroup>
      ) : (
        <div role="group" aria-labelledby={headingId} className="grid gap-2">
          {question.options.map((option) => (
            <OptionRow key={option.id} checked={selected.includes(option.id)}>
              <Checkbox
                checked={selected.includes(option.id)}
                onCheckedChange={(checked) =>
                  onChange(checked ? [...selected, option.id] : selected.filter((id) => id !== option.id))
                }
              />
              <span>{option.text}</span>
            </OptionRow>
          ))}
        </div>
      )}
    </li>
  )
}

function OptionRow({ checked, children }: { checked: boolean; children: React.ReactNode }) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm transition-colors hover:bg-muted/50',
        checked && 'border-primary/50 bg-muted/60',
      )}
    >
      {children}
    </label>
  )
}

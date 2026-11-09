import { zodResolver } from '@hookform/resolvers/zod'
import { PlusIcon, XIcon } from 'lucide-react'
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { type Question, type QuestionType, questionTypeLabels, useCreateQuestion, useUpdateQuestion } from '@/api/courses'
import { TextareaField } from '@/components/form/TextareaField'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { applyApiErrors } from '@/lib/forms'
import { MAX_OPTIONS, MIN_OPTIONS, type QuestionValues, questionSchema } from '@/lib/schemas/courses'

type Props = {
  courseId: number
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Brak pytania = tryb tworzenia. */
  question?: Question
  hasAttempts: boolean
}

export function QuestionFormDialog({ courseId, open, onOpenChange, question, hasAttempts }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-xl">
        {open && (
          <QuestionForm
            key={question?.id ?? 'new'}
            courseId={courseId}
            question={question}
            hasAttempts={hasAttempts}
            onDone={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

const emptyQuestion: QuestionValues = {
  text: '',
  type: 'SingleChoice',
  options: [
    { text: '', isCorrect: true },
    { text: '', isCorrect: false },
    { text: '', isCorrect: false },
  ],
}

const typeItems = Object.entries(questionTypeLabels).map(([value, label]) => ({ value, label }))

function QuestionForm({ courseId, question, hasAttempts, onDone }: { courseId: number; question?: Question; hasAttempts: boolean; onDone: () => void }) {
  const createQuestion = useCreateQuestion(courseId)
  const updateQuestion = useUpdateQuestion()
  const pending = createQuestion.isPending || updateQuestion.isPending

  const form = useForm<QuestionValues>({
    resolver: zodResolver(questionSchema),
    defaultValues: question
      ? { text: question.text, type: question.type, options: question.options.map(({ text, isCorrect }) => ({ text, isCorrect })) }
      : emptyQuestion,
  })
  const { fields, append, remove } = useFieldArray({ control: form.control, name: 'options' })
  const type = useWatch({ control: form.control, name: 'type' })
  const options = useWatch({ control: form.control, name: 'options' })

  const setCorrectSingle = (index: number) =>
    options.forEach((_, i) => form.setValue(`options.${i}.isCorrect`, i === index, { shouldDirty: true, shouldValidate: form.formState.isSubmitted }))

  const changeType = (next: QuestionType) => {
    form.setValue('type', next, { shouldDirty: true })
    // Przy zmianie na jednokrotny wybór zostawiamy tylko pierwszą zaznaczoną odpowiedź.
    if (next === 'SingleChoice') {
      const first = options.findIndex((o) => o.isCorrect)
      setCorrectSingle(first === -1 ? 0 : first)
    }
  }

  const onSubmit = form.handleSubmit((values) => {
    const callbacks = {
      onSuccess: () => {
        toast.success(question ? 'Zapisano pytanie.' : 'Dodano pytanie.')
        onDone()
      },
      onError: (error: unknown) => applyApiErrors(error, form.setError, ['text', 'type', 'options']),
    }
    if (question) updateQuestion.mutate({ id: question.id, ...values }, callbacks)
    else createQuestion.mutate(values, callbacks)
  })

  const optionsError = form.formState.errors.options?.root ?? form.formState.errors.options

  return (
    <form onSubmit={onSubmit} noValidate>
      <DialogHeader className="mb-4">
        <DialogTitle>{question ? 'Edycja pytania' : 'Nowe pytanie'}</DialogTitle>
        {question && hasAttempts && (
          <DialogDescription>
            Kursanci odpowiadali już na testy z tego kursu. Zmiana utworzy nową wersję pytania – zapisane wyniki pozostaną bez zmian.
          </DialogDescription>
        )}
      </DialogHeader>

      <FieldGroup>
        <TextareaField control={form.control} name="text" label="Treść pytania" rows={3} autoFocus />

        <Field>
          <FieldLabel htmlFor="type">Typ pytania</FieldLabel>
          <Select items={typeItems} value={type} onValueChange={(v) => v && changeType(v as QuestionType)}>
            <SelectTrigger id="type" className="w-full sm:w-64">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {typeItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <FieldSet>
          <FieldLegend variant="label">
            Odpowiedzi – zaznacz {type === 'SingleChoice' ? 'jedną poprawną' : 'wszystkie poprawne'}
          </FieldLegend>
          {type === 'MultipleChoice' && (
            <p className="-mt-2 text-xs text-muted-foreground">Pytanie jest zaliczone tylko przy zaznaczeniu kompletu poprawnych odpowiedzi.</p>
          )}

          <RadioGroup
            value={type === 'SingleChoice' ? String(options.findIndex((o) => o.isCorrect)) : ''}
            onValueChange={(v) => setCorrectSingle(Number(v))}
            className="gap-2"
          >
            {fields.map((field, index) => (
              <div key={field.id} className="flex items-start gap-2">
                <div className="flex h-8 w-6 items-center justify-center">
                  {type === 'SingleChoice' ? (
                    <RadioGroupItem value={String(index)} aria-label={`Odpowiedź ${index + 1} jest poprawna`} />
                  ) : (
                    <Controller
                      control={form.control}
                      name={`options.${index}.isCorrect`}
                      render={({ field: f }) => (
                        <Checkbox checked={f.value} onCheckedChange={f.onChange} aria-label={`Odpowiedź ${index + 1} jest poprawna`} />
                      )}
                    />
                  )}
                </div>
                <Controller
                  control={form.control}
                  name={`options.${index}.text`}
                  render={({ field: f, fieldState }) => (
                    <div className="flex-1">
                      <Input {...f} placeholder={`Odpowiedź ${index + 1}`} aria-invalid={fieldState.invalid} aria-label={`Treść odpowiedzi ${index + 1}`} />
                      {fieldState.error && <p className="mt-1 text-xs text-destructive">{fieldState.error.message}</p>}
                    </div>
                  )}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Usuń odpowiedź ${index + 1}`}
                  disabled={fields.length <= MIN_OPTIONS}
                  onClick={() => remove(index)}
                >
                  <XIcon />
                </Button>
              </div>
            ))}
          </RadioGroup>

          {optionsError?.message && <FieldError>{optionsError.message}</FieldError>}

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="self-start"
            disabled={fields.length >= MAX_OPTIONS}
            onClick={() => append({ text: '', isCorrect: false })}
          >
            <PlusIcon />
            Dodaj odpowiedź
          </Button>
        </FieldSet>
      </FieldGroup>

      <DialogFooter className="mt-6">
        <Button type="button" variant="outline" onClick={onDone}>
          Anuluj
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? 'Zapisywanie…' : question ? 'Zapisz pytanie' : 'Dodaj pytanie'}
        </Button>
      </DialogFooter>
    </form>
  )
}

import { type Control, useWatch } from 'react-hook-form'
import { NumberField } from '@/components/form/NumberField'
import { SwitchField } from '@/components/form/SwitchField'
import { TextareaField } from '@/components/form/TextareaField'
import { TextField } from '@/components/form/TextField'
import { FieldGroup, FieldSeparator } from '@/components/ui/field'
import { type CourseSettingsValues, MIN_PASS_THRESHOLD_PERCENT } from '@/lib/schemas/courses'

/** Pola ustawień kursu – wspólne dla dialogu tworzenia i zakładki „Ustawienia”. */
export function CourseSettingsFields({ control }: { control: Control<CourseSettingsValues> }) {
  const hasTimeLimit = useWatch({ control, name: 'hasTimeLimit' })

  return (
    <FieldGroup>
      <TextField control={control} name="title" label="Nazwa kursu" placeholder="np. Zasady bezpiecznej pracy" />
      <TextareaField control={control} name="description" label="Opis" rows={3} placeholder="Krótki opis widoczny dla kursanta" />
      <NumberField
        control={control}
        name="passThresholdPercent"
        label="Próg zaliczenia"
        suffix="%"
        min={MIN_PASS_THRESHOLD_PERCENT}
        max={100}
        description={`Odsetek poprawnych odpowiedzi liczony od wszystkich pytań testu – co najmniej ${MIN_PASS_THRESHOLD_PERCENT}%.`}
      />
      <FieldSeparator />
      <SwitchField control={control} name="hasTimeLimit" label="Limit czasu na test" description="Po upływie czasu test zostanie automatycznie wysłany." />
      {hasTimeLimit && <NumberField control={control} name="timeLimitMinutes" label="Czas na test" suffix="min" min={1} max={600} />}
      <SwitchField control={control} name="shuffleQuestions" label="Losowa kolejność pytań" />
      <SwitchField control={control} name="shuffleAnswers" label="Losowa kolejność odpowiedzi" />
    </FieldGroup>
  )
}

import type { ComponentProps } from 'react'
import { type Control, Controller, type FieldValues, type Path } from 'react-hook-form'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'

type Props<T extends FieldValues> = {
  control: Control<T>
  name: Path<T>
  label: string
  description?: string
  suffix?: string
} & Omit<ComponentProps<typeof Input>, 'name' | 'value' | 'onChange' | 'onBlur' | 'type'>

/** Pole liczbowe – pusta wartość trafia do formularza jako null. */
export function NumberField<T extends FieldValues>({ control, name, label, description, suffix, ...props }: Props<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={name}>{label}</FieldLabel>
          <div className="flex items-center gap-2">
            <Input
              id={name}
              type="number"
              inputMode="numeric"
              aria-invalid={fieldState.invalid}
              className="w-28"
              {...props}
              name={field.name}
              ref={field.ref}
              onBlur={field.onBlur}
              value={field.value ?? ''}
              onChange={(e) => field.onChange(e.target.value === '' ? null : e.target.valueAsNumber)}
            />
            {suffix && <span className="text-sm text-muted-foreground">{suffix}</span>}
          </div>
          {description && <FieldDescription>{description}</FieldDescription>}
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  )
}

import { zodResolver } from '@hookform/resolvers/zod'
import { WandSparklesIcon } from 'lucide-react'
import { useEffect } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { useCourses } from '@/api/courses'
import { type User, type UserRole, roleLabels } from '@/api/types'
import { useCreateUser, useUpdateUser } from '@/api/users'
import { TextField } from '@/components/form/TextField'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { applyApiErrors, generateTemporaryPassword } from '@/lib/forms'
import { MIN_PASSWORD_LENGTH } from '@/lib/schemas/common'
import { CourseChecklist } from './CourseChecklist'
import { type CreateUserValues, createUserSchema, type UpdateUserValues, updateUserSchema } from '@/lib/schemas/users'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Brak użytkownika = tryb tworzenia. */
  user?: User
  currentUserId?: number
}

export function UserFormDialog({ open, onOpenChange, user, currentUserId }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-md">
        {user ? (
          <EditUserForm key={user.id} user={user} isSelf={user.id === currentUserId} onDone={() => onOpenChange(false)} />
        ) : (
          open && <CreateUserForm onDone={() => onOpenChange(false)} />
        )}
      </DialogContent>
    </Dialog>
  )
}

const roleItems = Object.entries(roleLabels).map(([value, label]) => ({ value, label }))

function RoleSelect({ value, onChange, invalid, disabled }: { value: UserRole; onChange: (v: UserRole) => void; invalid?: boolean; disabled?: boolean }) {
  return (
    <Select items={roleItems} value={value} onValueChange={(v) => v && onChange(v as UserRole)} disabled={disabled}>
      <SelectTrigger id="role" className="w-full" aria-invalid={invalid}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {roleItems.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

function CreateUserForm({ onDone }: { onDone: () => void }) {
  const createUser = useCreateUser()
  const courses = useCourses()
  const form = useForm<CreateUserValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: { email: '', firstName: '', lastName: '', role: 'Learner', password: '', courseIds: [] },
  })
  const role = useWatch({ control: form.control, name: 'role' })

  useEffect(() => {
    form.setValue('password', generateTemporaryPassword())
  }, [form])

  const onSubmit = form.handleSubmit((values) =>
    createUser.mutate({ ...values, courseIds: values.role === 'Learner' ? values.courseIds : [] }, {
      onSuccess: (user) => {
        toast.success(`Utworzono konto ${user.email}.`, {
          description: `Hasło tymczasowe: ${values.password} – przekaż je pracownikowi.`,
          duration: 15_000,
        })
        onDone()
      },
      onError: (error) => applyApiErrors(error, form.setError, ['email', 'firstName', 'lastName', 'role', 'password', 'courseIds']),
    }),
  )

  return (
    <form onSubmit={onSubmit} noValidate>
      <DialogHeader>
        <DialogTitle>Nowy użytkownik</DialogTitle>
        <DialogDescription>Pracownik zmieni hasło tymczasowe przy pierwszym logowaniu.</DialogDescription>
      </DialogHeader>
      <FieldGroup className="py-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField control={form.control} name="firstName" label="Imię" autoFocus />
          <TextField control={form.control} name="lastName" label="Nazwisko" />
        </div>
        <TextField control={form.control} name="email" label="Adres e-mail" type="email" />
        <Controller
          control={form.control}
          name="role"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="role">Rola</FieldLabel>
              <RoleSelect value={field.value} onChange={field.onChange} invalid={fieldState.invalid} />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <div className="flex items-end gap-2">
          <div className="flex-1">
            <TextField
              control={form.control}
              name="password"
              label="Hasło tymczasowe"
              description={`Min. ${MIN_PASSWORD_LENGTH} znaków, litera i cyfra.`}
              autoComplete="off"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="mb-7 size-9"
            aria-label="Wygeneruj hasło"
            title="Wygeneruj hasło"
            onClick={() => form.setValue('password', generateTemporaryPassword(), { shouldValidate: true })}
          >
            <WandSparklesIcon />
          </Button>
        </div>
        {role === 'Learner' && (
          <Controller
            control={form.control}
            name="courseIds"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel>Przypisane kursy</FieldLabel>
                <CourseChecklist courses={courses.data} value={field.value} onChange={field.onChange} />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
        )}
      </FieldGroup>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Anuluj
        </Button>
        <Button type="submit" disabled={createUser.isPending}>
          {createUser.isPending ? 'Zapisywanie…' : 'Utwórz konto'}
        </Button>
      </DialogFooter>
    </form>
  )
}

function EditUserForm({ user, isSelf, onDone }: { user: User; isSelf: boolean; onDone: () => void }) {
  const updateUser = useUpdateUser()
  const form = useForm<UpdateUserValues>({
    resolver: zodResolver(updateUserSchema),
    defaultValues: {
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      isActive: user.isActive,
    },
  })

  const onSubmit = form.handleSubmit((values) =>
    updateUser.mutate(
      { id: user.id, ...values },
      {
        onSuccess: () => {
          toast.success('Zapisano zmiany.')
          onDone()
        },
        onError: (error) => applyApiErrors(error, form.setError, ['email', 'firstName', 'lastName', 'role', 'isActive']),
      },
    ),
  )

  return (
    <form onSubmit={onSubmit} noValidate>
      <DialogHeader>
        <DialogTitle>Edycja użytkownika</DialogTitle>
        <DialogDescription>
          {user.firstName} {user.lastName}
        </DialogDescription>
      </DialogHeader>
      <FieldGroup className="py-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField control={form.control} name="firstName" label="Imię" />
          <TextField control={form.control} name="lastName" label="Nazwisko" />
        </div>
        <TextField control={form.control} name="email" label="Adres e-mail" type="email" />
        <Controller
          control={form.control}
          name="role"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="role">Rola</FieldLabel>
              <RoleSelect value={field.value} onChange={field.onChange} invalid={fieldState.invalid} disabled={isSelf} />
              {isSelf && <FieldDescription>Nie możesz zmienić własnej roli.</FieldDescription>}
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          control={form.control}
          name="isActive"
          render={({ field, fieldState }) => (
            <Field orientation="horizontal" data-invalid={fieldState.invalid}>
              <FieldContent>
                <FieldLabel htmlFor="isActive">Konto aktywne</FieldLabel>
                <FieldDescription>Nieaktywny użytkownik nie może się zalogować.</FieldDescription>
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </FieldContent>
              <Switch id="isActive" checked={field.value} onCheckedChange={field.onChange} disabled={isSelf} />
            </Field>
          )}
        />
      </FieldGroup>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Anuluj
        </Button>
        <Button type="submit" disabled={updateUser.isPending}>
          {updateUser.isPending ? 'Zapisywanie…' : 'Zapisz'}
        </Button>
      </DialogFooter>
    </form>
  )
}

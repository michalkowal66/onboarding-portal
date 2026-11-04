import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import type { User } from '@/api/types'
import { useResetPassword } from '@/api/users'
import { TextField } from '@/components/form/TextField'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { FieldGroup } from '@/components/ui/field'
import { applyApiErrors, generateTemporaryPassword } from '@/lib/forms'
import { type ResetPasswordValues, resetPasswordSchema } from '@/lib/schemas/users'

type Props = { user?: User; onOpenChange: (open: boolean) => void }

export function ResetPasswordDialog({ user, onOpenChange }: Props) {
  return (
    <Dialog open={!!user} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        {user && <ResetPasswordForm key={user.id} user={user} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function ResetPasswordForm({ user, onDone }: { user: User; onDone: () => void }) {
  const resetPassword = useResetPassword()
  const form = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { newPassword: generateTemporaryPassword() },
  })

  const onSubmit = form.handleSubmit(({ newPassword }) =>
    resetPassword.mutate(
      { id: user.id, newPassword },
      {
        onSuccess: () => {
          toast.success('Nadano nowe hasło tymczasowe.', {
            description: `${user.email}: ${newPassword}`,
            duration: 15_000,
          })
          onDone()
        },
        onError: (error) => applyApiErrors(error, form.setError, ['newPassword']),
      },
    ),
  )

  return (
    <form onSubmit={onSubmit} noValidate>
      <DialogHeader>
        <DialogTitle>Reset hasła</DialogTitle>
        <DialogDescription>
          {user.firstName} {user.lastName} będzie musiał(a) ustawić własne hasło przy następnym logowaniu.
        </DialogDescription>
      </DialogHeader>
      <FieldGroup className="py-4">
        <TextField control={form.control} name="newPassword" label="Nowe hasło tymczasowe" autoComplete="off" autoFocus />
      </FieldGroup>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Anuluj
        </Button>
        <Button type="submit" disabled={resetPassword.isPending}>
          {resetPassword.isPending ? 'Zapisywanie…' : 'Ustaw hasło'}
        </Button>
      </DialogFooter>
    </form>
  )
}

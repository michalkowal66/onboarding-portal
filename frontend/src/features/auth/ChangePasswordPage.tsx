import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { useChangePassword, useLogout, useMe } from '@/api/auth'
import { TextField } from '@/components/form/TextField'
import { AuthCard } from '@/components/layout/AuthCard'
import { homePathFor } from '@/components/layout/navigation'
import { Button } from '@/components/ui/button'
import { FieldGroup } from '@/components/ui/field'
import { applyApiErrors } from '@/lib/forms'
import { type ChangePasswordValues, changePasswordSchema } from '@/lib/schemas/users'
import { MIN_PASSWORD_LENGTH } from '@/lib/schemas/common'
import { usePageTitle } from '@/hooks/use-page-title'

export function ChangePasswordPage() {
  usePageTitle('Zmiana hasła')
  const { data: me } = useMe()
  const changePassword = useChangePassword()
  const logout = useLogout()
  const navigate = useNavigate()
  const forced = me?.mustChangePassword ?? false

  const form = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  })

  const onSubmit = form.handleSubmit(({ currentPassword, newPassword }) =>
    changePassword.mutate(
      { currentPassword, newPassword },
      {
        onSuccess: (user) => {
          toast.success('Hasło zostało zmienione.')
          navigate(homePathFor(user.role), { replace: true })
        },
        onError: (error) => applyApiErrors(error, form.setError, ['currentPassword', 'newPassword']),
      },
    ),
  )

  return (
    <AuthCard
      title="Zmiana hasła"
      description={
        forced
          ? 'Logujesz się po raz pierwszy lub hasło zostało zresetowane. Ustaw własne hasło, aby kontynuować.'
          : 'Ustaw nowe hasło do swojego konta.'
      }
    >
      <form onSubmit={onSubmit} noValidate>
        <FieldGroup>
          <TextField control={form.control} name="currentPassword" label={forced ? 'Hasło tymczasowe' : 'Obecne hasło'} type="password" autoComplete="current-password" autoFocus />
          <TextField
            control={form.control}
            name="newPassword"
            label="Nowe hasło"
            type="password"
            autoComplete="new-password"
            description={`Co najmniej ${MIN_PASSWORD_LENGTH} znaków, w tym litera i cyfra.`}
          />
          <TextField control={form.control} name="confirmPassword" label="Powtórz nowe hasło" type="password" autoComplete="new-password" />
          <Button type="submit" className="w-full" disabled={changePassword.isPending}>
            {changePassword.isPending ? 'Zapisywanie…' : 'Zmień hasło'}
          </Button>
          {forced ? (
            <Button type="button" variant="ghost" onClick={() => logout.mutate(undefined, { onSettled: () => navigate('/logowanie') })}>
              Wyloguj się
            </Button>
          ) : (
            <Button type="button" variant="ghost" onClick={() => navigate(-1)}>
              Anuluj
            </Button>
          )}
        </FieldGroup>
      </form>
    </AuthCard>
  )
}

import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { useLogin, useMe } from '@/api/auth'
import { ApiError } from '@/api/client'
import { TextField } from '@/components/form/TextField'
import { AuthCard } from '@/components/layout/AuthCard'
import { homePathFor } from '@/components/layout/navigation'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { FieldGroup } from '@/components/ui/field'
import { type LoginValues, loginSchema } from '@/lib/schemas/users'
import { usePageTitle } from '@/hooks/use-page-title'

export function LoginPage() {
  usePageTitle('Logowanie')
  const { data: me } = useMe()
  const login = useLogin()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  // Przekierowanie tylko gdy ktoś wszedł na stronę logowania, będąc już zalogowanym. Po zalogowaniu
  // nawigację wykonuje onSuccess – podwójna nawigacja (np. na leniwie ładowaną stronę) gubiła stan formularzy.
  if (me && login.isIdle) return <Navigate to={homePathFor(me.role)} replace />

  const onSubmit = form.handleSubmit((values) =>
    login.mutate(values, {
      onSuccess: (user) => {
        if (user.mustChangePassword) navigate('/zmiana-hasla', { replace: true })
        else navigate(from && from !== '/logowanie' ? from : homePathFor(user.role), { replace: true })
      },
    }),
  )

  const errorMessage = login.error instanceof ApiError ? login.error.message : login.error ? 'Nie udało się połączyć z serwerem.' : null

  return (
    <AuthCard title="Logowanie" description="Zaloguj się danymi otrzymanymi od działu kadr.">
      <form onSubmit={onSubmit} noValidate>
        <FieldGroup>
          {errorMessage && (
            <Alert variant="destructive">
              <AlertDescription>{errorMessage}</AlertDescription>
            </Alert>
          )}
          <TextField control={form.control} name="email" label="Adres e-mail" type="email" autoComplete="username" autoFocus />
          <TextField control={form.control} name="password" label="Hasło" type="password" autoComplete="current-password" />
          <Button type="submit" className="w-full" disabled={login.isPending}>
            {login.isPending ? 'Logowanie…' : 'Zaloguj się'}
          </Button>
        </FieldGroup>
      </form>
    </AuthCard>
  )
}

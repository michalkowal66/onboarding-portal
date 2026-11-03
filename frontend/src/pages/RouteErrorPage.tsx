import { isRouteErrorResponse, Link, useRouteError } from 'react-router'
import { buttonVariants } from '@/components/ui/button'
import { NotFoundPage } from './NotFoundPage'

export function RouteErrorPage() {
  const error = useRouteError()
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFoundPage />

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-xl font-medium">Coś poszło nie tak</h1>
      <p className="max-w-md text-sm text-muted-foreground">
        Wystąpił nieoczekiwany błąd. Odśwież stronę, a jeśli problem się powtarza, skontaktuj się z działem kadr.
      </p>
      <Link to="/" className={buttonVariants({ variant: 'outline' })}>
        Strona główna
      </Link>
    </div>
  )
}

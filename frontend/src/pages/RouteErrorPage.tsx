import { isRouteErrorResponse, useRouteError } from 'react-router'
import { buttonVariants } from '@/components/ui/button'
import { isChunkLoadError, reloadAfterChunkError } from '@/lib/chunk-reload'
import { NotFoundPage } from './NotFoundPage'

export function RouteErrorPage() {
  const error = useRouteError()
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFoundPage />

  // Nieaktualna karta po wdrożeniu nowej wersji – pobieramy aktualną zamiast pokazywać błąd.
  if (isChunkLoadError(error) && reloadAfterChunkError()) return null

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-xl font-medium">Coś poszło nie tak</h1>
      <p className="max-w-md text-sm text-muted-foreground">
        Wystąpił nieoczekiwany błąd. Odśwież stronę, a jeśli problem się powtarza, skontaktuj się z działem kadr.
      </p>
      <div className="flex gap-2">
        <button type="button" className={buttonVariants()} onClick={() => window.location.reload()}>
          Odśwież stronę
        </button>
        <a href="/" className={buttonVariants({ variant: 'outline' })}>
          Strona główna
        </a>
      </div>
    </div>
  )
}

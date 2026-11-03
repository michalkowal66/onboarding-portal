import { Link } from 'react-router'
import { buttonVariants } from '@/components/ui/button'

export function NotFoundPage() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="text-5xl font-semibold text-muted-foreground">404</p>
      <h1 className="text-xl font-medium">Nie znaleziono strony</h1>
      <p className="text-sm text-muted-foreground">Adres jest nieprawidłowy albo strona została usunięta.</p>
      <Link to="/" className={buttonVariants()}>
        Wróć na stronę główną
      </Link>
    </div>
  )
}

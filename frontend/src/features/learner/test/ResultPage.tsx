import { CheckCircle2Icon, RotateCcwIcon, XCircleIcon } from 'lucide-react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { useAttempt, useStartAttempt } from '@/api/attempts'
import { ApiError } from '@/api/client'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { usePageTitle } from '@/hooks/use-page-title'
import { CertificateButton } from '../CertificateButton'
import { formatPercent } from '../courseStatus'

export function ResultPage() {
  const attemptId = useParams().attemptId!
  const attempt = useAttempt(attemptId)
  usePageTitle(attempt.data ? `Wynik: ${attempt.data.courseTitle}` : 'Wynik testu')
  const start = useStartAttempt()
  const navigate = useNavigate()

  if (attempt.error instanceof ApiError && attempt.error.status === 404) return <NotFoundPage />
  if (!attempt.data) return <Skeleton className="mx-auto h-96 max-w-3xl rounded-xl" />

  const a = attempt.data
  if (!a.result || !a.submittedAt) return <Navigate to={`/testy/${a.id}`} replace />
  const r = a.result

  const retry = () =>
    start.mutate(a.courseId, {
      onSuccess: ({ attemptId: id }) => navigate(`/testy/${id}`),
      onError: (error) => toast.error(error instanceof ApiError ? error.message : 'Nie udało się rozpocząć testu.'),
    })

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Card className={cn('text-center', r.passed ? 'border-emerald-600/40' : 'border-red-600/30')}>
        <CardHeader className="items-center">
          {r.passed ? (
            <CheckCircle2Icon className="mx-auto size-12 text-emerald-600" />
          ) : (
            <XCircleIcon className="mx-auto size-12 text-red-600" />
          )}
          <CardTitle className="text-2xl">{r.passed ? 'Test zaliczony!' : 'Test niezaliczony'}</CardTitle>
          <CardDescription>
            {a.courseTitle} · {formatDateTime(a.submittedAt)}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className={cn('text-5xl font-bold tabular-nums', r.passed ? 'text-emerald-700' : 'text-red-700')}>
            {formatPercent(r.scorePercent)}
          </p>
          {r.autoSubmitted && (
            <p className="text-sm font-medium text-amber-700">Czas na rozwiązanie minął – test został wysłany automatycznie.</p>
          )}
          <p className="text-sm text-muted-foreground">
            Poprawne odpowiedzi: {r.correctCount} z {r.totalCount} · próg zaliczenia: {r.passThresholdPercent}%
          </p>
          {!r.passed && (
            <p className="text-sm">Przejrzyj materiał jeszcze raz i podejdź do testu ponownie – liczba podejść nie jest ograniczona.</p>
          )}
          {r.passed && <p className="text-sm">Gratulacje! Pobierz zaświadczenie potwierdzające ukończenie szkolenia.</p>}
          <div className="flex flex-col justify-center gap-2 pt-2 sm:flex-row">
            {r.passed && <CertificateButton attemptId={a.id} />}
            {!r.passed && (
              <Button onClick={retry} disabled={start.isPending}>
                <RotateCcwIcon />
                Podejdź ponownie
              </Button>
            )}
            <Link to={`/kursy/${a.courseId}`} className={buttonVariants({ variant: 'outline' })}>
              Wróć do kursu
            </Link>
          </div>
        </CardContent>
      </Card>

      <section>
        <h2 className="mb-3 font-semibold">Twoje odpowiedzi</h2>
        <ol className="space-y-2">
          {a.questions.map((q, i) => (
            <li key={q.id} className="flex items-start gap-3 rounded-lg border p-3 text-sm">
              {q.isCorrect ? (
                <CheckCircle2Icon className="mt-0.5 size-5 shrink-0 text-emerald-600" aria-label="Poprawnie" />
              ) : (
                <XCircleIcon className="mt-0.5 size-5 shrink-0 text-red-600" aria-label="Błędnie" />
              )}
              <div>
                <p className="font-medium">
                  {i + 1}. {q.text}
                </p>
                <p className="text-muted-foreground">
                  Twoja odpowiedź:{' '}
                  {q.selectedOptionIds.length === 0
                    ? 'brak'
                    : q.options
                        .filter((o) => q.selectedOptionIds.includes(o.id))
                        .map((o) => o.text)
                        .join(', ')}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}

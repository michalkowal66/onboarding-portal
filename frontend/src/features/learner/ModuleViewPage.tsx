import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, FileTextIcon } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { ApiError } from '@/api/client'
import { myModuleQuery, useCompleteModule, useMyModule } from '@/api/learning'
import { Markdown } from '@/components/Markdown'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button, buttonVariants } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { usePageTitle } from '@/hooks/use-page-title'

export function ModuleViewPage() {
  const params = useParams()
  const courseId = Number(params.courseId)
  const moduleId = Number(params.moduleId)
  const module = useMyModule(moduleId)
  const queryClient = useQueryClient()
  // Przycisk zablokowany od kliknięcia aż do pokazania następnego modułu (po zmianie modułu blokada znika sama).
  const [movingFromId, setMovingFromId] = useState<number | null>(null)
  const moving = movingFromId === moduleId

  // Przy ponownym czytaniu ukończonego modułu następny jest już odblokowany – pobieramy go w tle.
  const nextModuleId = module.data?.completed ? module.data.nextModuleId : null
  useEffect(() => {
    if (nextModuleId) void queryClient.prefetchQuery(myModuleQuery(nextModuleId))
  }, [nextModuleId, queryClient])
  usePageTitle(module.data?.title)
  const complete = useCompleteModule()
  const navigate = useNavigate()

  if (module.error instanceof ApiError && module.error.status === 404) return <NotFoundPage />
  if (module.error instanceof ApiError && module.error.status === 403) {
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <Alert>
          <AlertDescription>{module.error.message}</AlertDescription>
        </Alert>
        <Link to={`/kursy/${courseId}`} className={buttonVariants({ variant: 'outline' })}>
          Wróć do kursu
        </Link>
      </div>
    )
  }
  if (!module.data) return <Skeleton className="h-[60svh] rounded-xl" />

  const m = module.data
  const pdfs = m.attachments.filter((a) => a.contentType === 'application/pdf')

  const goNext = () =>
    complete.mutate(m.id, {
      onSuccess: async (result) => {
        if (result.nextModuleId) {
          // Następny moduł odblokowuje się dopiero teraz – pobieramy go przed przejściem, żeby od razu pokazać
          // gotową treść. Przewinięcie na górę robi ScrollRestoration w tej samej klatce co zmiana treści.
          setMovingFromId(moduleId)
          await queryClient.prefetchQuery(myModuleQuery(result.nextModuleId))
          navigate(`/kursy/${courseId}/moduly/${result.nextModuleId}`)
        } else {
          if (result.allModulesCompleted) toast.success('Materiał ukończony! Możesz przystąpić do testu.')
          navigate(`/kursy/${courseId}`)
        }
      },
      onError: (error) => toast.error(error instanceof ApiError ? error.message : 'Nie udało się zapisać postępu.'),
    })

  return (
    <article className="mx-auto max-w-3xl">
      <Link to={`/kursy/${courseId}`} className={buttonVariants({ variant: 'ghost', size: 'sm', className: '-ml-2 mb-2' })}>
        <ArrowLeftIcon />
        {m.courseTitle}
      </Link>

      <div className="mb-6 space-y-2">
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>
            Moduł {m.order} z {m.moduleCount}
          </span>
          {m.completed && (
            <span className="flex items-center gap-1 text-emerald-700">
              <CheckIcon className="size-3.5" /> Przeczytany
            </span>
          )}
        </div>
        <Progress value={(m.order / m.moduleCount) * 100} aria-label={`Moduł ${m.order} z ${m.moduleCount}`} />
      </div>

      <h1 className="mb-6 text-2xl font-semibold tracking-tight md:text-3xl">{m.title}</h1>

      {m.contentMarkdown.trim() ? (
        <Markdown content={m.contentMarkdown} />
      ) : (
        <p className="text-muted-foreground">Ten moduł nie zawiera treści.</p>
      )}

      {pdfs.length > 0 && (
        <section className="mt-8 space-y-2">
          <h2 className="text-sm font-medium">Materiały do pobrania</h2>
          <ul className="space-y-2">
            {pdfs.map((a) => (
              <li key={a.id}>
                <a
                  href={a.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 rounded-lg border p-3 text-sm transition-colors hover:bg-muted/50"
                >
                  <FileTextIcon className="size-5 text-muted-foreground" />
                  {a.fileName}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      <nav className="mt-10 flex flex-col-reverse gap-2 border-t pt-6 sm:flex-row sm:justify-between">
        {m.previousModuleId ? (
          <Link to={`/kursy/${courseId}/moduly/${m.previousModuleId}`} className={buttonVariants({ variant: 'outline' })}>
            <ArrowLeftIcon />
            Poprzedni moduł
          </Link>
        ) : (
          <span />
        )}
        <Button onClick={goNext} disabled={complete.isPending || moving}>
          {m.nextModuleId ? 'Przeczytane – dalej' : 'Zakończ materiał'}
          <ArrowRightIcon />
        </Button>
      </nav>
    </article>
  )
}

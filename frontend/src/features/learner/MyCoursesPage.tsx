import { BookOpenIcon } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'

// Lista kursów kursanta – implementacja w kroku „Przypisania i widok kursanta”.
export function MyCoursesPage() {
  return (
    <>
      <PageHeader title="Moje kursy" description="Kursy przypisane przez dział kadr." />
      <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
        <BookOpenIcon className="size-8" />
        Nie masz jeszcze przypisanych kursów.
      </div>
    </>
  )
}

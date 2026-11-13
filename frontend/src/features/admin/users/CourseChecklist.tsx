import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Skeleton } from '@/components/ui/skeleton'

export type ChecklistCourse = { id: number; title: string; isPublished: boolean }

type Props = {
  courses: ChecklistCourse[] | undefined
  value: number[]
  onChange: (value: number[]) => void
}

/** Lista kursów do zaznaczenia przy przypisywaniu kursantowi. */
export function CourseChecklist({ courses, value, onChange }: Props) {
  if (!courses) return <Skeleton className="h-24 w-full" />
  if (courses.length === 0) return <p className="text-sm text-muted-foreground">Nie utworzono jeszcze żadnych kursów.</p>

  const toggle = (id: number, checked: boolean) =>
    onChange(checked ? [...value, id] : value.filter((v) => v !== id))

  return (
    <ul className="max-h-64 divide-y overflow-y-auto rounded-lg border">
      {courses.map((course) => (
        <li key={course.id}>
          <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5 text-sm hover:bg-muted/50">
            <Checkbox checked={value.includes(course.id)} onCheckedChange={(checked) => toggle(course.id, checked)} />
            <span className="flex-1">{course.title}</span>
            {!course.isPublished && (
              <Badge variant="outline" title="Kursant zobaczy kurs dopiero po publikacji">
                Szkic
              </Badge>
            )}
          </label>
        </li>
      ))}
    </ul>
  )
}

import { Progress } from '@/components/ui/progress'

/** Pasek postępu kursu: moduły + test końcowy. */
export function CourseProgress({ percent, label }: { percent: number; label?: string }) {
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>{label ?? 'Postęp'}</span>
        <span className="font-medium text-foreground">{percent}%</span>
      </div>
      <Progress value={percent} aria-label={`Postęp kursu: ${percent}%`} />
    </div>
  )
}

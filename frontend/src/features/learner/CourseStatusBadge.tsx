import type { CourseStatus } from '@/api/learning'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { courseStatusClasses, courseStatusLabels } from './courseStatus'

export function CourseStatusBadge({ status, className }: { status: CourseStatus; className?: string }) {
  return (
    <Badge variant="outline" className={cn(courseStatusClasses[status], className)}>
      {courseStatusLabels[status]}
    </Badge>
  )
}

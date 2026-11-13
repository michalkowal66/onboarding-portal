import type { CourseStatus } from '@/api/learning'

export const courseStatusLabels: Record<CourseStatus, string> = {
  NotStarted: 'Nierozpoczęty',
  InProgress: 'W trakcie',
  ReadyForTest: 'Czeka na test',
  Failed: 'Test niezaliczony',
  Passed: 'Zaliczony',
}

export const courseStatusClasses: Record<CourseStatus, string> = {
  NotStarted: 'border-border text-muted-foreground',
  InProgress: 'border-sky-600/30 bg-sky-50 text-sky-800',
  ReadyForTest: 'border-amber-600/30 bg-amber-50 text-amber-800',
  Failed: 'border-red-600/30 bg-red-50 text-red-800',
  Passed: 'border-emerald-600/30 bg-emerald-50 text-emerald-800',
}

export const formatPercent = (value: number) =>
  `${new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 2 }).format(value)}%`

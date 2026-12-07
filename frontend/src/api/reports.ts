import { useQuery } from '@tanstack/react-query'
import type { AttemptHistoryItem } from './attempts'
import { api } from './client'
import type { CourseStatus } from './learning'

export type CourseReportSummary = {
  courseId: number
  title: string
  isPublished: boolean
  assignedCount: number
  passedCount: number
  failedCount: number
  inProgressCount: number
  notStartedCount: number
  attemptCount: number
  averageScorePercent: number | null
  averageBestScorePercent: number | null
  passRatePercent: number
}

export type LearnerReportRow = {
  userId: number
  firstName: string
  lastName: string
  email: string
  isActive: boolean
  status: CourseStatus
  progressPercent: number
  completedModules: number
  moduleCount: number
  attemptCount: number
  bestScorePercent: number | null
  lastAttemptAt: string | null
  passedAt: string | null
  passedAttemptId: string | null
  openAttemptStartedAt: string | null
  assignedAt: string
}

export type CourseReport = { summary: CourseReportSummary; learners: LearnerReportRow[] }

export const reportsKeys = {
  courses: ['admin', 'reports', 'courses'] as const,
  course: (id: number) => ['admin', 'reports', 'courses', id] as const,
  userAttempts: (userId: number) => ['admin', 'users', userId, 'attempts'] as const,
}

export const useCoursesReport = () =>
  useQuery({ queryKey: reportsKeys.courses, queryFn: () => api.get<CourseReportSummary[]>('/admin/reports/courses'), staleTime: 0 })

export const useCourseReport = (id: number) =>
  useQuery({ queryKey: reportsKeys.course(id), queryFn: () => api.get<CourseReport>(`/admin/reports/courses/${id}`), staleTime: 0 })

export const useUserAttempts = (userId: number | undefined) =>
  useQuery({
    queryKey: reportsKeys.userAttempts(userId ?? 0),
    queryFn: () => api.get<AttemptHistoryItem[]>(`/admin/users/${userId}/attempts`),
    enabled: userId !== undefined,
    staleTime: 0,
  })

export const coursesReportCsvUrl = '/api/admin/reports/courses.csv'
export const courseReportCsvUrl = (id: number) => `/api/admin/reports/courses/${id}.csv`

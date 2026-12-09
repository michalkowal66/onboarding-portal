import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { AttemptHistoryItem } from './attempts'
import { api } from './client'
import { DEFAULT_PAGE_SIZE, type PagedResult, toQueryString } from './paging'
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
  formerLearnerCount: number
  formerAttemptCount: number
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
  isAssigned: boolean
  assignedAt: string | null
}

export type LearnerFilter = 'All' | 'Pending' | 'Active' | 'Former' | CourseStatus
export type CourseReportPage = { summary: CourseReportSummary; learners: PagedResult<LearnerReportRow> }
export type CourseReportParams = { search?: string; filter?: LearnerFilter; page?: number }

export const reportsKeys = {
  courses: ['admin', 'reports', 'courses'] as const,
  course: (id: number, params: CourseReportParams) => ['admin', 'reports', 'courses', id, params] as const,
  userAttempts: (userId: number) => ['admin', 'users', userId, 'attempts'] as const,
}

export const useCoursesReport = () =>
  useQuery({ queryKey: reportsKeys.courses, queryFn: () => api.get<CourseReportSummary[]>('/admin/reports/courses'), staleTime: 0 })

export const useCourseReport = (id: number, params: CourseReportParams) =>
  useQuery({
    queryKey: reportsKeys.course(id, params),
    queryFn: () =>
      api.get<CourseReportPage>(
        `/admin/reports/courses/${id}${toQueryString({ ...params, filter: params.filter === 'All' ? undefined : params.filter, pageSize: DEFAULT_PAGE_SIZE })}`,
      ),
    placeholderData: keepPreviousData,
    staleTime: 0,
  })

export const useUserAttempts = (userId: number | undefined) =>
  useQuery({
    queryKey: reportsKeys.userAttempts(userId ?? 0),
    queryFn: () => api.get<AttemptHistoryItem[]>(`/admin/users/${userId}/attempts`),
    enabled: userId !== undefined,
    staleTime: 0,
  })

export const coursesReportCsvUrl = '/api/admin/reports/courses.csv'
export const courseReportCsvUrl = (id: number) => `/api/admin/reports/courses/${id}.csv`

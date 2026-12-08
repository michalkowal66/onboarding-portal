import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Attachment } from './courses'
import { api } from './client'

export type CourseStatus = 'NotStarted' | 'InProgress' | 'ReadyForTest' | 'Failed' | 'Passed'

export type MyCourse = {
  id: number
  title: string
  description: string
  moduleCount: number
  completedModules: number
  questionCount: number
  timeLimitMinutes: number | null
  passThresholdPercent: number
  progressPercent: number
  status: CourseStatus
  attemptCount: number
  bestScorePercent: number | null
  openAttemptId: string | null
  assignedAt: string
}

export type MyModuleSummary = { id: number; order: number; title: string; completed: boolean; locked: boolean }
export type MyCourseDetail = { course: MyCourse; modules: MyModuleSummary[] }

export type MyModule = {
  id: number
  courseId: number
  courseTitle: string
  order: number
  moduleCount: number
  title: string
  contentMarkdown: string
  attachments: Attachment[]
  completed: boolean
  previousModuleId: number | null
  nextModuleId: number | null
}

export type CompleteModuleResult = { nextModuleId: number | null; allModulesCompleted: boolean }

export const learningKeys = {
  all: ['my'] as const,
  courses: () => ['my', 'courses'] as const,
  course: (id: number) => ['my', 'courses', id] as const,
  module: (id: number) => ['my', 'modules', id] as const,
}

export const useMyCourses = () =>
  useQuery({ queryKey: learningKeys.courses(), queryFn: () => api.get<MyCourse[]>('/my/courses') })

export const useMyCourse = (id: number) =>
  useQuery({ queryKey: learningKeys.course(id), queryFn: () => api.get<MyCourseDetail>(`/my/courses/${id}`) })

/** Wspólna definicja zapytania o moduł – używana także do pobrania następnego modułu z wyprzedzeniem. */
export const myModuleQuery = (id: number) =>
  queryOptions({ queryKey: learningKeys.module(id), queryFn: () => api.get<MyModule>(`/my/modules/${id}`) })

export const useMyModule = (id: number) => useQuery(myModuleQuery(id))

export function useCompleteModule() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (moduleId: number) => api.post<CompleteModuleResult>(`/my/modules/${moduleId}/complete`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: learningKeys.all }),
  })
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'
import type { QuestionType } from './courses'
import { learningKeys } from './learning'

export type AttemptOption = { id: number; text: string }
export type AttemptQuestion = {
  id: number
  text: string
  type: QuestionType
  options: AttemptOption[]
  selectedOptionIds: number[]
  isCorrect: boolean | null
}
export type AttemptResult = {
  correctCount: number
  totalCount: number
  scorePercent: number
  passed: boolean
  passThresholdPercent: number
  autoSubmitted: boolean
}
export type Attempt = {
  id: string
  courseId: number
  courseTitle: string
  startedAt: string
  expiresAt: string | null
  submittedAt: string | null
  serverNow: string
  questions: AttemptQuestion[]
  result: AttemptResult | null
}
export type AttemptHistoryItem = {
  id: string
  courseId: number
  courseTitle: string
  startedAt: string
  submittedAt: string
  correctCount: number
  totalCount: number
  scorePercent: number
  passed: boolean
  autoSubmitted: boolean
}
export type SubmittedAnswer = { questionId: number; selectedOptionIds: number[] }

export const attemptsKeys = {
  attempt: (id: string) => ['my', 'attempts', id] as const,
  history: (courseId?: number) => ['my', 'attempts', 'history', courseId ?? 'all'] as const,
}

export const useAttempt = (id: string) =>
  useQuery({ queryKey: attemptsKeys.attempt(id), queryFn: () => api.get<Attempt>(`/my/attempts/${id}`), staleTime: 0 })

export const useAttemptHistory = (courseId?: number) =>
  useQuery({
    queryKey: attemptsKeys.history(courseId),
    queryFn: () => api.get<AttemptHistoryItem[]>(`/my/attempts${courseId ? `?courseId=${courseId}` : ''}`),
  })

export function useStartAttempt() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (courseId: number) => api.post<{ attemptId: string; resumed: boolean }>(`/my/courses/${courseId}/attempts`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: learningKeys.all }),
  })
}

export const saveAnswer = (attemptId: string, questionId: number, selectedOptionIds: number[]) =>
  api.put<void>(`/my/attempts/${attemptId}/answers/${questionId}`, { selectedOptionIds })

export function useSubmitAttempt(attemptId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ answers, timedOut = false }: { answers: SubmittedAnswer[]; timedOut?: boolean }) =>
      api.post<Attempt>(`/my/attempts/${attemptId}/submit`, { answers, timedOut }),
    onSuccess: (attempt) => {
      queryClient.setQueryData(attemptsKeys.attempt(attemptId), attempt)
      return queryClient.invalidateQueries({ queryKey: learningKeys.all, refetchType: 'none' })
    },
  })
}

/** Adres PDF zaświadczenia – serwer zwraca 403, jeśli podejście nie jest zaliczone. */
export const certificateUrl = (attemptId: string) => `/api/attempts/${attemptId}/certificate`

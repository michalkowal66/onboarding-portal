import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'

export type QuestionType = 'SingleChoice' | 'MultipleChoice'

export const questionTypeLabels: Record<QuestionType, string> = {
  SingleChoice: 'Jednokrotny wybór',
  MultipleChoice: 'Wielokrotny wybór',
}

export type CourseListItem = {
  id: number
  title: string
  description: string
  isPublished: boolean
  moduleCount: number
  questionCount: number
  assignedCount: number
  createdAt: string
}

export type CourseSettings = {
  id: number
  title: string
  description: string
  passThresholdPercent: number
  timeLimitMinutes: number | null
  shuffleQuestions: boolean
  shuffleAnswers: boolean
  isPublished: boolean
  hasAttempts: boolean
  createdAt: string
}

export type ModuleSummary = { id: number; order: number; title: string; attachmentCount: number }
export type AnswerOption = { id: number; text: string; isCorrect: boolean }
export type Question = { id: number; order: number; text: string; type: QuestionType; options: AnswerOption[] }
export type CourseDetail = { course: CourseSettings; modules: ModuleSummary[]; questions: Question[] }

export type Attachment = { id: number; fileName: string; contentType: string; sizeBytes: number; url: string }
export type ModuleDetail = {
  id: number
  courseId: number
  courseTitle: string
  order: number
  title: string
  contentMarkdown: string
  attachments: Attachment[]
}

export type CourseSettingsInput = Omit<CourseSettings, 'id' | 'isPublished' | 'hasAttempts' | 'createdAt'>
export type UpdateCourseInput = CourseSettingsInput & { id: number; isPublished: boolean }
export type ModuleInput = { title: string; contentMarkdown: string }
export type QuestionInput = { text: string; type: QuestionType; options: { text: string; isCorrect: boolean }[] }

export const coursesKeys = {
  all: ['admin', 'courses'] as const,
  list: () => [...coursesKeys.all, 'list'] as const,
  detail: (id: number) => [...coursesKeys.all, 'detail', id] as const,
  module: (id: number) => ['admin', 'modules', id] as const,
}

// ---------- Kursy ----------

export const useCourses = () =>
  useQuery({ queryKey: coursesKeys.list(), queryFn: () => api.get<CourseListItem[]>('/admin/courses') })

export const useCourse = (id: number) =>
  useQuery({ queryKey: coursesKeys.detail(id), queryFn: () => api.get<CourseDetail>(`/admin/courses/${id}`) })

/** Po każdej zmianie w kursie odświeżamy listę i szczegóły (liczniki, kolejność). */
function useInvalidateCourses() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: coursesKeys.all })
}

export function useCreateCourse() {
  const invalidate = useInvalidateCourses()
  return useMutation({
    mutationFn: (input: CourseSettingsInput) => api.post<CourseSettings>('/admin/courses', input),
    onSuccess: invalidate,
  })
}

export function useUpdateCourse() {
  const invalidate = useInvalidateCourses()
  return useMutation({
    mutationFn: ({ id, ...input }: UpdateCourseInput) => api.put<CourseSettings>(`/admin/courses/${id}`, input),
    onSuccess: invalidate,
  })
}

export function useDeleteCourse() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => api.delete<void>(`/admin/courses/${id}`),
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: coursesKeys.detail(id) })
      return queryClient.invalidateQueries({ queryKey: coursesKeys.list() })
    },
  })
}

/** Kurs w polu wyboru (np. przy przypisywaniu kursów). */
export type CourseOption = { id: number; title: string; isPublished: boolean }

/** Podpowiedzi kursów z serwera – wyszukiwanie po nazwie z limitem wyników. */
export const useCourseLookup = (search: string) =>
  useQuery({
    queryKey: [...coursesKeys.all, 'lookup', search],
    queryFn: () => api.get<CourseOption[]>(`/admin/courses/lookup?search=${encodeURIComponent(search)}`),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  })

// ---------- Moduły ----------

export const useModule = (id: number) =>
  useQuery({ queryKey: coursesKeys.module(id), queryFn: () => api.get<ModuleDetail>(`/admin/modules/${id}`) })

export function useCreateModule(courseId: number) {
  const invalidate = useInvalidateCourses()
  return useMutation({
    mutationFn: (input: ModuleInput) => api.post<ModuleDetail>(`/admin/courses/${courseId}/modules`, input),
    onSuccess: invalidate,
  })
}

export function useUpdateModule() {
  const queryClient = useQueryClient()
  const invalidate = useInvalidateCourses()
  return useMutation({
    mutationFn: ({ id, ...input }: ModuleInput & { id: number }) => api.put<ModuleDetail>(`/admin/modules/${id}`, input),
    onSuccess: (module) => {
      queryClient.setQueryData(coursesKeys.module(module.id), module)
      return invalidate()
    },
  })
}

export function useDeleteModule() {
  const invalidate = useInvalidateCourses()
  return useMutation({
    mutationFn: (id: number) => api.delete<void>(`/admin/modules/${id}`),
    onSuccess: invalidate,
  })
}

export function useReorderModules(courseId: number) {
  const invalidate = useInvalidateCourses()
  return useMutation({
    mutationFn: (moduleIds: number[]) => api.put<void>(`/admin/courses/${courseId}/modules/order`, { moduleIds }),
    onSettled: invalidate,
  })
}

// ---------- Załączniki ----------

export function useUploadAttachment(moduleId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (file: File) => {
      const form = new FormData()
      form.append('file', file)
      return api.post<Attachment>(`/admin/modules/${moduleId}/attachments`, form)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: coursesKeys.module(moduleId) }),
  })
}

export function useDeleteAttachment(moduleId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (attachmentId: number) => api.delete<void>(`/admin/attachments/${attachmentId}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: coursesKeys.module(moduleId) }),
  })
}

// ---------- Pytania ----------

export function useCreateQuestion(courseId: number) {
  const invalidate = useInvalidateCourses()
  return useMutation({
    mutationFn: (input: QuestionInput) => api.post<Question>(`/admin/courses/${courseId}/questions`, input),
    onSuccess: invalidate,
  })
}

export function useUpdateQuestion() {
  const invalidate = useInvalidateCourses()
  return useMutation({
    mutationFn: ({ id, ...input }: QuestionInput & { id: number }) => api.put<Question>(`/admin/questions/${id}`, input),
    onSuccess: invalidate,
  })
}

export function useDeleteQuestion() {
  const invalidate = useInvalidateCourses()
  return useMutation({
    mutationFn: (id: number) => api.delete<void>(`/admin/questions/${id}`),
    onSuccess: invalidate,
  })
}

export function useReorderQuestions(courseId: number) {
  const invalidate = useInvalidateCourses()
  return useMutation({
    mutationFn: (questionIds: number[]) => api.put<void>(`/admin/courses/${courseId}/questions/order`, { questionIds }),
    onSettled: invalidate,
  })
}

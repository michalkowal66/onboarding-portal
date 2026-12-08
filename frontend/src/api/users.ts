import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'
import { DEFAULT_PAGE_SIZE, type PagedResult, toQueryString } from './paging'
import type { User, UserRole } from './types'

export type UserFilters = { search?: string; role?: UserRole; page?: number }
export type CreateUserInput = Pick<User, 'email' | 'firstName' | 'lastName' | 'role'> & { password: string; courseIds: number[] }
export type UpdateUserInput = Pick<User, 'id' | 'email' | 'firstName' | 'lastName' | 'role' | 'isActive'>

export const usersKeys = {
  all: ['users'] as const,
  list: (filters: UserFilters) => ['users', 'list', filters] as const,
}

export function useUsers(filters: UserFilters) {
  return useQuery({
    queryKey: usersKeys.list(filters),
    queryFn: () =>
      api.get<PagedResult<User>>(
        `/admin/users${toQueryString({ search: filters.search, role: filters.role, page: filters.page, pageSize: DEFAULT_PAGE_SIZE })}`,
      ),
    placeholderData: keepPreviousData,
  })
}

export function useCreateUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateUserInput) => api.post<User>('/admin/users', input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: usersKeys.all }),
  })
}

export function useUpdateUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...input }: UpdateUserInput) => api.put<User>(`/admin/users/${id}`, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: usersKeys.all }),
  })
}

export function useResetPassword() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, newPassword }: { id: number; newPassword: string }) =>
      api.post<User>(`/admin/users/${id}/reset-password`, { newPassword }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: usersKeys.all }),
  })
}

// ---------- Przypisania kursów ----------

export type UserAssignment = {
  courseId: number
  title: string
  isPublished: boolean
  assignedAt: string
}

export const assignmentsKey = (userId: number) => ['admin', 'assignments', userId] as const

export const useUserAssignments = (userId: number | undefined) =>
  useQuery({
    queryKey: assignmentsKey(userId ?? 0),
    queryFn: () => api.get<UserAssignment[]>(`/admin/users/${userId}/assignments`),
    enabled: userId !== undefined,
  })

export function useSetUserAssignments() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ userId, courseIds }: { userId: number; courseIds: number[] }) =>
      api.put<UserAssignment[]>(`/admin/users/${userId}/assignments`, { courseIds }),
    onSuccess: (data, { userId }) => {
      queryClient.setQueryData(assignmentsKey(userId), data)
      return queryClient.invalidateQueries({ queryKey: ['admin', 'courses'] })
    },
  })
}

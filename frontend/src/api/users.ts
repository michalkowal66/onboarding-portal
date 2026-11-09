import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'
import type { User, UserRole } from './types'

export type UserFilters = { search?: string; role?: UserRole }
export type CreateUserInput = Pick<User, 'email' | 'firstName' | 'lastName' | 'role'> & { password: string }
export type UpdateUserInput = Pick<User, 'id' | 'email' | 'firstName' | 'lastName' | 'role' | 'isActive'>

export const usersKeys = {
  all: ['users'] as const,
  list: (filters: UserFilters) => ['users', 'list', filters] as const,
}

export function useUsers(filters: UserFilters) {
  const params = new URLSearchParams()
  if (filters.search) params.set('search', filters.search)
  if (filters.role) params.set('role', filters.role)
  const qs = params.toString()

  return useQuery({
    queryKey: usersKeys.list(filters),
    queryFn: () => api.get<User[]>(`/admin/users${qs ? `?${qs}` : ''}`),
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

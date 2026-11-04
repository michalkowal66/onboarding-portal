import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, ApiError } from './client'
import { meQueryKey } from './queryClient'
import type { User } from './types'

export type LoginInput = { email: string; password: string }
export type ChangePasswordInput = { currentPassword: string; newPassword: string }

async function fetchMe(): Promise<User | null> {
  try {
    return await api.get<User>('/auth/me')
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null
    throw error
  }
}

export const useMe = () =>
  useQuery({ queryKey: meQueryKey, queryFn: fetchMe, staleTime: Infinity })

export function useLogin() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: LoginInput) => api.post<User>('/auth/login', input),
    onSuccess: (user) => {
      queryClient.clear()
      queryClient.setQueryData(meQueryKey, user)
    },
  })
}

export function useLogout() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => api.post<void>('/auth/logout'),
    onSettled: () => {
      queryClient.clear()
      queryClient.setQueryData(meQueryKey, null)
    },
  })
}

export function useChangePassword() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ChangePasswordInput) => api.post<User>('/auth/change-password', input),
    onSuccess: (user) => queryClient.setQueryData(meQueryKey, user),
  })
}

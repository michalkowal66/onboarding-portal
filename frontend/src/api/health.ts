import { useQuery } from '@tanstack/react-query'
import { api } from './client'

export type HealthResponse = { status: string; database: boolean }

export const useHealth = () =>
  useQuery({ queryKey: ['health'], queryFn: () => api.get<HealthResponse>('/health') })

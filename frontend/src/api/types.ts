export type UserRole = 'Admin' | 'Learner'

export type User = {
  id: number
  email: string
  firstName: string
  lastName: string
  role: UserRole
  isActive: boolean
  mustChangePassword: boolean
  createdAt: string
}

export const roleLabels: Record<UserRole, string> = {
  Admin: 'Administrator',
  Learner: 'Kursant',
}

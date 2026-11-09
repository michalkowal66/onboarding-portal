import { BookOpenIcon, LibraryIcon, type LucideIcon, UsersIcon } from 'lucide-react'
import type { UserRole } from '@/api/types'

export type NavItem = { to: string; label: string; icon: LucideIcon }

export const navigation: Record<UserRole, NavItem[]> = {
  Admin: [
    { to: '/admin/kursy', label: 'Kursy', icon: LibraryIcon },
    { to: '/admin/uzytkownicy', label: 'Użytkownicy', icon: UsersIcon },
  ],
  Learner: [{ to: '/moje-kursy', label: 'Moje kursy', icon: BookOpenIcon }],
}

export function homePathFor(role: UserRole | undefined) {
  return role === 'Admin' ? '/admin/kursy' : '/moje-kursy'
}

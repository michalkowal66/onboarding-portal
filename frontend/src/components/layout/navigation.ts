import { BarChart3Icon, BookOpenIcon, HistoryIcon, LibraryIcon, type LucideIcon, UsersIcon } from 'lucide-react'
import type { UserRole } from '@/api/types'

/** `matches` – dodatkowe prefiksy ścieżek, przy których pozycja menu jest aktywna. */
export type NavItem = { to: string; label: string; icon: LucideIcon; matches?: string[] }

export const navigation: Record<UserRole, NavItem[]> = {
  Admin: [
    { to: '/admin/kursy', label: 'Kursy', icon: LibraryIcon },
    { to: '/admin/uzytkownicy', label: 'Użytkownicy', icon: UsersIcon },
    { to: '/admin/raporty', label: 'Raporty', icon: BarChart3Icon },
  ],
  Learner: [
    { to: '/moje-kursy', label: 'Moje kursy', icon: BookOpenIcon, matches: ['/kursy/', '/testy/'] },
    { to: '/historia', label: 'Historia wyników', icon: HistoryIcon, matches: ['/podejscia/'] },
  ],
}

export function homePathFor(role: UserRole | undefined) {
  return role === 'Admin' ? '/admin/kursy' : '/moje-kursy'
}

export const isNavItemActive = (item: NavItem, pathname: string) =>
  [item.to, ...(item.matches ?? [])].some((prefix) => pathname.startsWith(prefix))

import { Navigate, Outlet, useLocation } from 'react-router'
import { useMe } from '@/api/auth'
import type { UserRole } from '@/api/types'
import { FullPageSpinner } from '@/components/layout/FullPageSpinner'
import { homePathFor } from '@/components/layout/navigation'

/** Wymaga zalogowania; przy wymuszonej zmianie hasła kieruje na /zmiana-hasla. */
export function RequireAuth() {
  const { data: me, isPending } = useMe()
  const location = useLocation()

  if (isPending) return <FullPageSpinner />
  if (!me) return <Navigate to="/logowanie" replace state={{ from: location.pathname }} />
  if (me.mustChangePassword && location.pathname !== '/zmiana-hasla') {
    return <Navigate to="/zmiana-hasla" replace />
  }
  return <Outlet />
}

/** Wymaga określonej roli. Serwer i tak weryfikuje uprawnienia – to tylko wygoda UI. */
export function RequireRole({ role }: { role: UserRole }) {
  const { data: me } = useMe()
  if (me?.role !== role) return <Navigate to="/" replace />
  return <Outlet />
}

export function HomeRedirect() {
  const { data: me } = useMe()
  return <Navigate to={homePathFor(me?.role)} replace />
}

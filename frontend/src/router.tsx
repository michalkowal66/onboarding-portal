import { createBrowserRouter } from 'react-router'
import { AppLayout } from '@/components/layout/AppLayout'
import { UsersPage } from '@/features/admin/users/UsersPage'
import { ChangePasswordPage } from '@/features/auth/ChangePasswordPage'
import { HomeRedirect, RequireAuth, RequireRole } from '@/features/auth/guards'
import { LoginPage } from '@/features/auth/LoginPage'
import { MyCoursesPage } from '@/features/learner/MyCoursesPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { RouteErrorPage } from '@/pages/RouteErrorPage'

export const router = createBrowserRouter([
  {
    errorElement: <RouteErrorPage />,
    children: [
      { path: '/logowanie', element: <LoginPage /> },
      {
        element: <RequireAuth />,
        children: [
          { path: '/zmiana-hasla', element: <ChangePasswordPage /> },
          {
            element: <AppLayout />,
            children: [
              { index: true, element: <HomeRedirect /> },
              {
                element: <RequireRole role="Learner" />,
                children: [{ path: '/moje-kursy', element: <MyCoursesPage /> }],
              },
              {
                element: <RequireRole role="Admin" />,
                children: [{ path: '/admin/uzytkownicy', element: <UsersPage /> }],
              },
            ],
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])

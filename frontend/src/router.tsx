import { createBrowserRouter } from 'react-router'
import { AppLayout } from '@/components/layout/AppLayout'
import { ChangePasswordPage } from '@/features/auth/ChangePasswordPage'
import { HomeRedirect, RequireAuth, RequireRole } from '@/features/auth/guards'
import { LoginPage } from '@/features/auth/LoginPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { RouteErrorPage } from '@/pages/RouteErrorPage'

/**
 * Strony kursanta i panelu administratora ładowane są na żądanie (osobne paczki JS) –
 * kursant nie pobiera kodu panelu administracyjnego, a pierwsze wczytanie jest szybsze.
 */
const page = <T extends Record<string, React.ComponentType>>(load: () => Promise<T>, name: keyof T) => async () => ({
  Component: (await load())[name],
})

const learner = () => import('@/features/learner')
const admin = () => import('@/features/admin')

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
                children: [
                  { path: '/moje-kursy', lazy: page(learner, 'MyCoursesPage') },
                  { path: '/kursy/:courseId', lazy: page(learner, 'LearnerCoursePage') },
                  { path: '/kursy/:courseId/moduly/:moduleId', lazy: page(learner, 'ModuleViewPage') },
                  { path: '/testy/:attemptId', lazy: page(learner, 'TestPage') },
                  { path: '/podejscia/:attemptId/wynik', lazy: page(learner, 'ResultPage') },
                  { path: '/historia', lazy: page(learner, 'HistoryPage') },
                ],
              },
              {
                element: <RequireRole role="Admin" />,
                children: [
                  { path: '/admin/uzytkownicy', lazy: page(admin, 'UsersPage') },
                  { path: '/admin/kursy', lazy: page(admin, 'CoursesPage') },
                  { path: '/admin/kursy/:courseId', lazy: page(admin, 'CourseEditorPage') },
                  { path: '/admin/kursy/:courseId/moduly/:moduleId', lazy: page(admin, 'ModuleEditorPage') },
                  { path: '/admin/raporty', lazy: page(admin, 'ReportsPage') },
                  { path: '/admin/raporty/:courseId', lazy: page(admin, 'CourseReportPage') },
                ],
              },
            ],
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])

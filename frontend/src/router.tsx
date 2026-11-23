import { createBrowserRouter } from 'react-router'
import { AppLayout } from '@/components/layout/AppLayout'
import { CourseEditorPage } from '@/features/admin/courses/CourseEditorPage'
import { CoursesPage } from '@/features/admin/courses/CoursesPage'
import { ModuleEditorPage } from '@/features/admin/courses/ModuleEditorPage'
import { CourseReportPage } from '@/features/admin/reports/CourseReportPage'
import { ReportsPage } from '@/features/admin/reports/ReportsPage'
import { UsersPage } from '@/features/admin/users/UsersPage'
import { ChangePasswordPage } from '@/features/auth/ChangePasswordPage'
import { HomeRedirect, RequireAuth, RequireRole } from '@/features/auth/guards'
import { LoginPage } from '@/features/auth/LoginPage'
import { HistoryPage } from '@/features/learner/HistoryPage'
import { LearnerCoursePage } from '@/features/learner/LearnerCoursePage'
import { ModuleViewPage } from '@/features/learner/ModuleViewPage'
import { MyCoursesPage } from '@/features/learner/MyCoursesPage'
import { ResultPage } from '@/features/learner/test/ResultPage'
import { TestPage } from '@/features/learner/test/TestPage'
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
                children: [
                  { path: '/moje-kursy', element: <MyCoursesPage /> },
                  { path: '/kursy/:courseId', element: <LearnerCoursePage /> },
                  { path: '/kursy/:courseId/moduly/:moduleId', element: <ModuleViewPage /> },
                  { path: '/testy/:attemptId', element: <TestPage /> },
                  { path: '/podejscia/:attemptId/wynik', element: <ResultPage /> },
                  { path: '/historia', element: <HistoryPage /> },
                ],
              },
              {
                element: <RequireRole role="Admin" />,
                children: [
                  { path: '/admin/uzytkownicy', element: <UsersPage /> },
                  { path: '/admin/kursy', element: <CoursesPage /> },
                  { path: '/admin/kursy/:courseId', element: <CourseEditorPage /> },
                  { path: '/admin/kursy/:courseId/moduly/:moduleId', element: <ModuleEditorPage /> },
                  { path: '/admin/raporty', element: <ReportsPage /> },
                  { path: '/admin/raporty/:courseId', element: <CourseReportPage /> },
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

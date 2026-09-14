import { createBrowserRouter } from 'react-router-dom'

import { AppLayout } from '@/components/layout/AppLayout'
import { FlagsPage } from '@/pages/FlagsPage'
import { HomePage } from '@/pages/HomePage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { TestsPage } from '@/pages/TestsPage'

import { ROUTES } from './paths'

export const router = createBrowserRouter(
  [
    {
      path: ROUTES.home,
      element: <AppLayout />,
      errorElement: <NotFoundPage />,
      children: [
        { index: true, element: <HomePage /> },
        { path: ROUTES.flags, element: <FlagsPage /> },
        { path: ROUTES.tests, element: <TestsPage /> },
        { path: '*', element: <NotFoundPage /> },
      ],
    },
  ],
  // On GitHub Pages the app is served from /<repo>/, which Vite exposes here.
  { basename: import.meta.env.BASE_URL },
)

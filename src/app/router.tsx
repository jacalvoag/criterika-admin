import {
  createBrowserRouter,
  createMemoryRouter,
  Navigate,
  type RouteObject,
} from 'react-router-dom';
import { LoginPage } from '@/features/auth/LoginPage';
import { PublicOnly, RequireAuth } from '@/features/auth/RequireAuth';
import { VerifyCodePage } from '@/features/auth/VerifyCodePage';
import { AppShell } from './AppShell';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { ForbiddenPage } from './pages/ForbiddenPage';
import { NotFoundPage } from './pages/NotFoundPage';

export function buildRoutes(protectedExtras: RouteObject[] = []): RouteObject[] {
  return [
    {
      path: '/',
      element: <AppShell />,
      children: [
        {
          element: <PublicOnly />,
          children: [{ path: 'ingresar', element: <LoginPage /> }],
        },
        { path: 'verificar-codigo', element: <VerifyCodePage /> },
        {
          element: <RequireAuth />,
          children: [
            { index: true, element: <Navigate to="/inicio" replace /> },
            { path: 'inicio', element: <DashboardPage /> },
            {
              path: 'unidades',
              lazy: async () => ({
                Component: (await import('@/features/units/UnitsPage')).UnitsPage,
              }),
            },
            {
              path: 'unidades/:unitId',
              lazy: async () => ({
                Component: (await import('@/features/units/UnitEditorPage')).UnitEditorPage,
              }),
            },
            { path: '403', element: <ForbiddenPage /> },
            ...protectedExtras,
          ],
        },
        { path: '*', element: <NotFoundPage /> },
      ],
    },
  ];
}

export function createAppRouter() {
  return createBrowserRouter(buildRoutes());
}

export function createTestRouter(initialEntries: string[], protectedExtras: RouteObject[] = []) {
  return createMemoryRouter(buildRoutes(protectedExtras), { initialEntries });
}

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
            {
              path: 'diccionario',
              lazy: async () => ({
                Component: (await import('@/features/terms/TermsPage')).TermsPage,
              }),
            },
            {
              path: 'diccionario/nuevo',
              lazy: async () => ({
                Component: (await import('@/features/terms/TermEditorPage')).NewTermPage,
              }),
            },
            {
              path: 'diccionario/:termId',
              lazy: async () => ({
                Component: (await import('@/features/terms/TermEditorPage')).TermEditorPage,
              }),
            },
            {
              path: 'unidades/:unitId/niveles',
              lazy: async () => ({
                Component: (await import('@/features/levels/LevelsPage')).LevelsPage,
              }),
            },
            {
              path: 'niveles/:levelId',
              lazy: async () => ({
                Component: (await import('@/features/levels/LevelEditorPage')).LevelEditorPage,
              }),
            },
            {
              path: 'niveles/:levelId/actividades/nueva',
              lazy: async () => ({
                Component: (await import('@/features/activities/ActivityEditorPage'))
                  .NewActivityPage,
              }),
            },
            {
              path: 'actividades/:activityId',
              lazy: async () => ({
                Component: (await import('@/features/activities/ActivityEditorPage'))
                  .ActivityEditorPage,
              }),
            },
            {
              path: 'actividades/:activityId/tablero',
              lazy: async () => ({
                Component: (await import('@/features/activities/BoardReviewPage')).BoardReviewPage,
              }),
            },
            {
              path: 'unidades/:unitId/carta',
              lazy: async () => ({
                Component: (await import('@/features/cards/CardPage')).CardPage,
              }),
            },
            {
              path: 'cartas/:cardId/evoluciones',
              lazy: async () => ({
                Component: (await import('@/features/cards/EvolutionsPage')).EvolutionsPage,
              }),
            },
            {
              path: 'jugadores',
              lazy: async () => ({
                Component: (await import('@/features/players/PlayersPage')).PlayersPage,
              }),
            },
            {
              path: 'jugadores/:playerId',
              lazy: async () => ({
                Component: (await import('@/features/players/PlayerPage')).PlayerPage,
              }),
            },
            {
              path: 'jugadores/:playerId/sanciones',
              lazy: async () => ({
                Component: (await import('@/features/moderation/SanctionsPage')).SanctionsPage,
              }),
            },
            {
              path: 'revision',
              lazy: async () => ({
                Component: (await import('@/features/moderation/ReviewCasesPage')).ReviewCasesPage,
              }),
            },
            {
              path: 'revision/:caseId',
              lazy: async () => ({
                Component: (await import('@/features/moderation/ReviewCasePage')).ReviewCasePage,
              }),
            },
            {
              path: 'privacidad',
              lazy: async () => ({
                Component: (await import('@/features/privacy/PrivacyRequestsPage'))
                  .PrivacyRequestsPage,
              }),
            },
            {
              path: 'privacidad/:requestId',
              lazy: async () => ({
                Component: (await import('@/features/privacy/PrivacyRequestPage'))
                  .PrivacyRequestPage,
              }),
            },
            {
              path: 'documentos-legales',
              lazy: async () => ({
                Component: (await import('@/features/legal/LegalDocumentsPage')).LegalDocumentsPage,
              }),
            },
            {
              path: 'documentos-legales/nuevo',
              lazy: async () => ({
                Component: (await import('@/features/legal/LegalDocumentEditorPage'))
                  .NewLegalDocumentPage,
              }),
            },
            {
              path: 'documentos-legales/:documentVersionId',
              lazy: async () => ({
                Component: (await import('@/features/legal/LegalDocumentEditorPage'))
                  .LegalDocumentEditorPage,
              }),
            },
            {
              path: 'auditoria',
              lazy: async () => ({
                Component: (await import('@/features/audit/AuditPage')).AuditPage,
              }),
            },
            {
              path: 'mantenimiento',
              lazy: async () => ({
                Component: (await import('@/features/maintenance/MaintenancePage')).MaintenancePage,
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

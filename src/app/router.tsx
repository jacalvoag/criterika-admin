import { createBrowserRouter, createMemoryRouter, type RouteObject } from 'react-router-dom';
import { BasePage } from './pages/BasePage';
import { ForbiddenPage } from './pages/ForbiddenPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { buildNavItems, Shell } from '@/shared/ui/Shell';
import { isNavigable, viewRegistry } from './views';

const navItems = buildNavItems(viewRegistry.filter(isNavigable));

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <Shell navItems={navItems} />,
    children: [
      { index: true, element: <BasePage /> },
      { path: '403', element: <ForbiddenPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];

export function createAppRouter() {
  return createBrowserRouter(routes);
}

export function createTestRouter(initialEntries: string[]) {
  return createMemoryRouter(routes, { initialEntries });
}

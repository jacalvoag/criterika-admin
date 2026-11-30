import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider, type RouteObject } from 'react-router-dom';
import { AppProviders } from '@/app/AppProviders';
import { createTestRouter } from '@/app/router';
import { createAppServices } from '@/app/services';

export function renderApp(entries: string[], protectedExtras: RouteObject[] = []) {
  const services = createAppServices({ channel: null, retryQueries: false });
  const router = createTestRouter(entries, protectedExtras);
  const view = render(
    <AppProviders services={services}>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return { ...view, services, router };
}

export function renderRoute(element: React.ReactElement, path = '/') {
  const services = createAppServices({ channel: null, retryQueries: false });
  const router = createMemoryRouter([{ path: '*', element }], { initialEntries: [path] });
  const view = render(
    <AppProviders services={services}>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return { ...view, services, router };
}

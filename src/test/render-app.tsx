import { render } from '@testing-library/react';
import { RouterProvider, type RouteObject } from 'react-router-dom';
import { AppProviders } from '@/app/AppProviders';
import { createTestRouter } from '@/app/router';
import { createAppServices } from '@/app/services';

export function renderApp(entries: string[], protectedExtras: RouteObject[] = []) {
  const services = createAppServices({ channel: null });
  const router = createTestRouter(entries, protectedExtras);
  const view = render(
    <AppProviders services={services}>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return { ...view, services, router };
}

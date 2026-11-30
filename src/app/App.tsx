import { useState } from 'react';
import { RouterProvider } from 'react-router-dom';
import { AppProviders } from './AppProviders';
import { createAppRouter } from './router';
import { createAppServices } from './services';

export function App() {
  const [services] = useState(() => createAppServices());
  const [router] = useState(createAppRouter);

  return (
    <AppProviders services={services}>
      <RouterProvider router={router} />
    </AppProviders>
  );
}

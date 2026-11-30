import type { ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { ReauthProvider } from '@/features/auth/reauth';
import { SessionProvider } from '@/features/auth/session-context';
import type { AppServices } from './services';

type AppProvidersProps = {
  services: AppServices;
  children: ReactNode;
};

export function AppProviders({ services, children }: AppProvidersProps) {
  return (
    <QueryClientProvider client={services.queryClient}>
      <SessionProvider manager={services.manager} challenges={services.challenges}>
        <ReauthProvider>{children}</ReauthProvider>
      </SessionProvider>
    </QueryClientProvider>
  );
}

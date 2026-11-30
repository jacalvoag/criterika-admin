import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from 'react';
import type { SessionManager, SessionSnapshot } from './session-manager';
import type { ChallengeStore } from './stores';

type AuthServices = {
  manager: SessionManager;
  challenges: ChallengeStore;
};

const AuthContext = createContext<AuthServices | null>(null);

type SessionProviderProps = AuthServices & { children: ReactNode };

export function SessionProvider({ manager, challenges, children }: SessionProviderProps) {
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) void manager.revalidate();
    };
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, [manager]);

  return <AuthContext value={{ manager, challenges }}>{children}</AuthContext>;
}

function useAuthServices(): AuthServices {
  const services = useContext(AuthContext);
  if (!services) throw new Error('SessionProvider no está presente en el árbol.');
  return services;
}

export function useSessionManager(): SessionManager {
  return useAuthServices().manager;
}

export function useChallengeStore(): ChallengeStore {
  return useAuthServices().challenges;
}

export function useSession(): SessionSnapshot {
  const { manager } = useAuthServices();
  return useSyncExternalStore(manager.subscribe, manager.getSnapshot);
}

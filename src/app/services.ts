import type { QueryClient } from '@tanstack/react-query';
import {
  browserLockRunner,
  SessionManager,
  type BroadcastLike,
} from '@/features/auth/session-manager';
import { ChallengeStore } from '@/features/auth/stores';
import { configureAuthBridge } from '@/shared/http/auth-bridge';
import { createQueryClient } from './query-client';

export type AppServices = {
  queryClient: QueryClient;
  manager: SessionManager;
  challenges: ChallengeStore;
};

export type ServiceOverrides = {
  channel?: BroadcastLike | null;
  retryQueries?: boolean;
};

function openChannel(): BroadcastLike | null {
  if (typeof BroadcastChannel === 'undefined') return null;
  return new BroadcastChannel('criterika-admin-session');
}

export function createAppServices(overrides: ServiceOverrides = {}): AppServices {
  const queryClient = createQueryClient({ retry: overrides.retryQueries });
  const challenges = new ChallengeStore();
  const manager = new SessionManager({
    onCleared: () => {
      queryClient.clear();
      challenges.clear();
    },
    runExclusive: browserLockRunner(),
    channel: 'channel' in overrides ? overrides.channel : openChannel(),
  });
  configureAuthBridge(manager.bridge);
  return { queryClient, manager, challenges };
}

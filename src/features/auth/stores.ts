import { useSyncExternalStore } from 'react';
import type { Challenge } from './schemas';

export type ChallengeState = {
  challenge: Challenge;
  clockOffsetMs: number;
  returnTo: string | null;
};

export class ChallengeStore {
  private state: ChallengeState | null = null;
  private listeners = new Set<() => void>();

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = (): ChallengeState | null => this.state;

  set(state: ChallengeState): void {
    this.state = state;
    this.emit();
  }

  clear(): void {
    if (this.state === null) return;
    this.state = null;
    this.emit();
  }

  private emit(): void {
    this.listeners.forEach((listener) => listener());
  }
}

export function useChallengeState(store: ChallengeStore): ChallengeState | null {
  return useSyncExternalStore(store.subscribe, store.getSnapshot);
}

export function clockOffsetFrom(serverDate: Date | null): number {
  return serverDate ? serverDate.getTime() - Date.now() : 0;
}

export function remainingSeconds(targetIso: string, clockOffsetMs: number): number {
  const remaining = new Date(targetIso).getTime() - (Date.now() + clockOffsetMs);
  return Math.max(0, Math.ceil(remaining / 1000));
}

export function safeReturnPath(candidate: unknown): string | null {
  if (typeof candidate !== 'string') return null;
  if (!candidate.startsWith('/') || candidate.startsWith('//')) return null;
  if (candidate.startsWith('/ingresar') || candidate.startsWith('/verificar-codigo')) return null;
  return candidate;
}

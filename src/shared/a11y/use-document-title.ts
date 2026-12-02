import { useContext, useEffect, useSyncExternalStore } from 'react';
import { UNSAFE_LocationContext } from 'react-router-dom';

export const APP_NAME = 'Criterika · Panel administrativo';

export function composeTitle(pageTitle: string | null): string {
  return pageTitle ? `${pageTitle} · ${APP_NAME}` : APP_NAME;
}

type Entry = { path: string; title: string };

let explicit: Entry | null = null;
let fallback: Entry | null = null;
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function titleFor(path: string): string | null {
  if (explicit?.path === path) return explicit.title;
  if (fallback?.path === path) return fallback.title;
  return null;
}

function register(kind: 'explicit' | 'fallback', path: string, title: string) {
  if (kind === 'explicit') explicit = { path, title };
  else fallback = { path, title };
  notify();
  return () => {
    if (kind === 'explicit' && explicit?.path === path && explicit.title === title) explicit = null;
    if (kind === 'fallback' && fallback?.path === path && fallback.title === title) fallback = null;
    notify();
  };
}

function useCurrentPath(): string {
  return useContext(UNSAFE_LocationContext)?.location.pathname ?? '';
}

export function usePageTitle(pageTitle: string): void {
  const pathname = useCurrentPath();
  useEffect(() => register('explicit', pathname, pageTitle), [pathname, pageTitle]);
}

export function useFallbackPageTitle(pageTitle: string | null): void {
  const pathname = useCurrentPath();
  useEffect(() => {
    if (pageTitle === null) return;
    return register('fallback', pathname, pageTitle);
  }, [pathname, pageTitle]);
}

export function useRoutePageTitle(pathname: string): string | null {
  return useSyncExternalStore(
    subscribe,
    () => titleFor(pathname),
    () => null,
  );
}

export function useRouteHeading(pathname: string): string | null {
  return useSyncExternalStore(
    subscribe,
    () => (explicit?.path === pathname ? explicit.title : null),
    () => null,
  );
}

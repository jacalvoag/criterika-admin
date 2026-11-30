import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { describeError } from '@/shared/http/describe-error';
import { ErrorNotice } from '@/shared/ui/ErrorNotice';
import { LoadingIndicator } from '@/shared/ui/LoadingIndicator';
import { useSession, useSessionManager } from './session-context';

export function RequireAuth() {
  const manager = useSessionManager();
  const session = useSession();
  const location = useLocation();

  useEffect(() => {
    void manager.ensureSession();
  }, [manager]);

  if (session.status === 'unknown' || session.status === 'checking') {
    return <LoadingIndicator label="Comprobando sesión" />;
  }

  if (session.status === 'error') {
    return (
      <ErrorNotice
        error={session.error ?? describeError(null)}
        onRetry={() => void manager.ensureSession()}
      />
    );
  }

  if (session.status === 'anonymous') {
    const explicitLogout = session.notice === 'logout' || session.notice === 'logout-unconfirmed';
    const from = explicitLogout ? undefined : `${location.pathname}${location.search}`;
    return <Navigate to="/ingresar" replace state={from ? { from } : undefined} />;
  }

  return <Outlet />;
}

export function PublicOnly() {
  const manager = useSessionManager();
  const session = useSession();

  useEffect(() => {
    void manager.ensureSession();
  }, [manager]);

  if (session.status === 'unknown' || session.status === 'checking') {
    return <LoadingIndicator label="Comprobando sesión" />;
  }

  if (session.status === 'error') {
    return (
      <ErrorNotice
        error={session.error ?? describeError(null)}
        onRetry={() => void manager.ensureSession()}
      />
    );
  }

  if (session.status === 'authenticated') return <Navigate to="/" replace />;

  return <Outlet />;
}

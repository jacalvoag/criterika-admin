import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SessionExpiryNotice } from '@/features/auth/SessionExpiryNotice';
import { useSession, useSessionManager } from '@/features/auth/session-context';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { buildNavItems, Shell } from '@/shared/ui/Shell';
import { isNavigable, viewRegistry } from './views';

const navItems = buildNavItems(viewRegistry.filter(isNavigable));

export function AppShell() {
  const session = useSession();
  const manager = useSessionManager();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);

  const authenticated = session.status === 'authenticated' && session.identity !== null;

  const handleLogout = async () => {
    await manager.logout();
    void navigate('/ingresar', { replace: true });
  };

  return (
    <>
      <Shell
        navItems={authenticated ? navItems : []}
        identityName={authenticated ? session.identity?.nombre : null}
        banner={authenticated ? <SessionExpiryNotice expiresAt={session.sessionExpiresAt} /> : null}
        actions={
          authenticated ? (
            <button
              type="button"
              className="button button--secondary"
              onClick={() => setConfirming(true)}
            >
              Cerrar sesión
            </button>
          ) : null
        }
      />
      {confirming ? (
        <ConfirmDialog
          title="¿Cerrar sesión?"
          description="Saldrás del panel de administración en este navegador."
          confirmLabel="Cerrar sesión"
          onConfirm={handleLogout}
          onClose={() => setConfirming(false)}
        />
      ) : null}
    </>
  );
}

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSession, useSessionManager } from '@/features/auth/session-context';
import { buildNavItems, Shell } from '@/shared/ui/Shell';
import { isNavigable, viewRegistry } from './views';

const navItems = buildNavItems(viewRegistry.filter(isNavigable));

export function AppShell() {
  const session = useSession();
  const manager = useSessionManager();
  const navigate = useNavigate();
  const [closing, setClosing] = useState(false);

  const authenticated = session.status === 'authenticated' && session.identity !== null;

  const handleLogout = async () => {
    setClosing(true);
    await manager.logout();
    setClosing(false);
    void navigate('/ingresar', { replace: true });
  };

  return (
    <Shell
      navItems={authenticated ? navItems : []}
      identity={
        authenticated ? (
          <span>
            <span className="visually-hidden">Administrador: </span>
            {session.identity?.nombre}
          </span>
        ) : null
      }
      actions={
        authenticated ? (
          <button
            type="button"
            className="button button--secondary"
            onClick={() => void handleLogout()}
            disabled={closing}
          >
            {closing ? 'Cerrando…' : 'Cerrar sesión'}
          </button>
        ) : null
      }
    />
  );
}

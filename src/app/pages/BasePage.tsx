import { useSession } from '@/features/auth/session-context';
import { PageHeader } from '@/shared/ui/PageHeader';

export function BasePage() {
  const session = useSession();

  return (
    <>
      <PageHeader title="Panel administrativo" />
      {session.identity ? <p>Sesión iniciada como {session.identity.nombre}.</p> : null}
      <p>
        Esta es la base técnica del panel. Las vistas se incorporan por entregas; consulta el
        registro de avance en la documentación del repositorio.
      </p>
    </>
  );
}

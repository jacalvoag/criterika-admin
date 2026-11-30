import { Link } from 'react-router-dom';
import { PageHeader } from '@/shared/ui/PageHeader';

export function ForbiddenPage() {
  return (
    <>
      <PageHeader title="Acceso denegado" />
      <p>Tu cuenta no tiene permiso para abrir esta sección.</p>
      <p>
        <Link to="/">Volver al inicio</Link>
      </p>
    </>
  );
}

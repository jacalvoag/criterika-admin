import { Link } from 'react-router-dom';
import { PageHeader } from '@/shared/ui/PageHeader';

export function NotFoundPage() {
  return (
    <>
      <PageHeader title="Página no encontrada" />
      <p>La dirección que abriste no existe en el panel.</p>
      <p>
        <Link to="/">Volver al inicio</Link>
      </p>
    </>
  );
}

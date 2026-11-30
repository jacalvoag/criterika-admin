import { PageHeader } from '@/shared/ui/PageHeader';

export function BasePage() {
  return (
    <>
      <PageHeader title="Panel administrativo" />
      <p>
        Esta es la base técnica del panel. Las vistas se incorporan por entregas; consulta el
        registro de avance en la documentación del repositorio.
      </p>
    </>
  );
}

import { Link } from 'react-router-dom';
import { useCursorList } from '@/shared/api/queries';
import { formatInstant } from '@/shared/api/format';
import { DataTable } from '@/shared/ui/DataTable';
import { EmptyState } from '@/shared/ui/EmptyState';
import { LoadMore } from '@/shared/ui/LoadMore';
import { Notice } from '@/shared/ui/Notice';
import { PageHeader } from '@/shared/ui/PageHeader';
import { ResourceState } from '@/shared/ui/ResourceState';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { legalKeys, type LegalDocument } from './api';
import { changeLabels, legalStatuses, typeLabels, type LegalStatus } from './legal-form';

const statusView: Record<LegalStatus, { label: string; tone: 'neutral' | 'success' | 'warning' }> =
  {
    BORRADOR: { label: 'Borrador', tone: 'warning' },
    VIGENTE: { label: 'Vigente', tone: 'success' },
    HISTORICO: { label: 'Histórico', tone: 'neutral' },
    PUBLICADO: { label: 'Publicado', tone: 'neutral' },
  };

export function LegalDocumentsPage() {
  const list = useCursorList<LegalDocument>(legalKeys.list, '/admin/legal/documents');
  const statuses = legalStatuses(list.items, !list.hasNextPage);

  return (
    <div className="stack">
      <PageHeader
        title="Documentos legales"
        description="Términos y aviso de privacidad. Cada versión publicada se conserva como evidencia histórica."
        actions={
          <Link className="button" to="/documentos-legales/nuevo">
            Nueva versión
          </Link>
        }
      />
      {list.hasNextPage ? (
        <Notice tone="warning" title="Vigencia sin determinar">
          Hay más versiones sin cargar; la versión vigente se indica solo cuando la lista está
          completa.
        </Notice>
      ) : null}
      <ResourceState
        isPending={list.isPending}
        error={list.error}
        onRetry={() => void list.refetch()}
        loadingLabel="Cargando documentos"
      >
        {list.items.length === 0 ? (
          <EmptyState title="Sin documentos">
            <p>Aún no hay versiones de documentos legales.</p>
          </EmptyState>
        ) : (
          <>
            <DataTable
              caption="Versiones de documentos legales"
              rows={list.items}
              rowKey={(document) => document.id}
              columns={[
                { id: 'tipo', header: 'Documento', cell: (document) => typeLabels[document.tipo] },
                {
                  id: 'version',
                  header: 'Versión',
                  cell: (document) => (
                    <Link to={`/documentos-legales/${document.id}`}>{document.version}</Link>
                  ),
                },
                {
                  id: 'estado',
                  header: 'Estado',
                  cell: (document) => {
                    const view = statusView[statuses.get(document.id) ?? 'BORRADOR'];
                    return <StatusBadge label={view.label} tone={view.tone} />;
                  },
                },
                {
                  id: 'cambio',
                  header: 'Tipo de cambio',
                  cell: (document) => changeLabels[document.tipoCambio],
                },
                {
                  id: 'publicado',
                  header: 'Publicado',
                  cell: (document) =>
                    document.publicadoEn ? formatInstant(document.publicadoEn) : 'Sin publicar',
                },
              ]}
            />
            <LoadMore
              hasMore={list.hasNextPage}
              isLoading={list.isFetchingNextPage}
              onLoadMore={() => void list.fetchNextPage()}
            />
          </>
        )}
      </ResourceState>
    </div>
  );
}

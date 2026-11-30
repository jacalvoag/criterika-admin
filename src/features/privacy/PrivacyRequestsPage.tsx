import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCursorList } from '@/shared/api/queries';
import { formatInstant } from '@/shared/api/format';
import { DataTable } from '@/shared/ui/DataTable';
import { EmptyState } from '@/shared/ui/EmptyState';
import { LoadMore } from '@/shared/ui/LoadMore';
import { PageHeader } from '@/shared/ui/PageHeader';
import { ResourceState } from '@/shared/ui/ResourceState';
import { SelectField } from '@/shared/ui/SelectField';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { privacyKeys, type AdminPrivacyRequest } from './api';
import { PrivacyStateBadge, stateOptions, typeLabels, typeOptions } from './privacy-labels';

function isOverdue(request: AdminPrivacyRequest) {
  return request.estado !== 'COMPLETADA' && new Date(request.limiteRespuestaEn) < new Date();
}

export function PrivacyRequestsPage() {
  const [estado, setEstado] = useState('');
  const [tipo, setTipo] = useState('');
  const list = useCursorList<AdminPrivacyRequest>(privacyKeys.list, '/admin/privacy/requests', {
    ...(estado ? { estado } : {}),
    ...(tipo ? { tipo } : {}),
  });

  return (
    <div className="stack">
      <PageHeader
        title="Privacidad"
        description="Solicitudes de derechos sobre datos personales. Las solicitudes llegan por los canales públicos; este panel no las crea."
      />
      <div className="toolbar">
        <SelectField
          label="Estado de la solicitud"
          options={stateOptions}
          value={estado}
          onChange={(event) => setEstado(event.target.value)}
        />
        <SelectField
          label="Tipo de solicitud"
          options={typeOptions}
          value={tipo}
          onChange={(event) => setTipo(event.target.value)}
        />
      </div>
      <ResourceState
        isPending={list.isPending}
        error={list.error}
        onRetry={() => void list.refetch()}
        loadingLabel="Cargando solicitudes"
      >
        {list.items.length === 0 ? (
          <EmptyState title="Sin solicitudes">
            <p>No hay solicitudes de privacidad con este filtro.</p>
          </EmptyState>
        ) : (
          <>
            <DataTable
              caption="Solicitudes de privacidad"
              rows={list.items}
              rowKey={(request) => request.id}
              columns={[
                {
                  id: 'folio',
                  header: 'Folio',
                  cell: (request) => <Link to={`/privacidad/${request.id}`}>{request.folio}</Link>,
                },
                { id: 'tipo', header: 'Tipo', cell: (request) => typeLabels[request.tipo] },
                {
                  id: 'estado',
                  header: 'Estado',
                  cell: (request) => <PrivacyStateBadge estado={request.estado} />,
                },
                {
                  id: 'identidad',
                  header: 'Identidad',
                  cell: (request) => (
                    <StatusBadge
                      label={request.identidadVerificada ? 'Acreditada' : 'Sin acreditar'}
                      tone={request.identidadVerificada ? 'success' : 'warning'}
                    />
                  ),
                },
                {
                  id: 'respuesta',
                  header: 'Límite de respuesta',
                  cell: (request) => (
                    <>
                      {formatInstant(request.limiteRespuestaEn)}
                      {isOverdue(request) ? (
                        <>
                          {' '}
                          <StatusBadge label="Plazo vencido" tone="danger" />
                        </>
                      ) : null}
                    </>
                  ),
                },
                {
                  id: 'ejecucion',
                  header: 'Límite de ejecución',
                  cell: (request) =>
                    request.limiteEjecucionEn
                      ? formatInstant(request.limiteEjecucionEn)
                      : 'Sin definir',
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

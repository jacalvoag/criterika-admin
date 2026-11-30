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
import { moderationKeys, type ReviewCase } from './api';

export const caseTypeLabels: Record<ReviewCase['tipo'], string> = {
  RECOMPENSA_DUPLICADA: 'Recompensa duplicada',
  SALDO_INCONSISTENTE: 'Saldo inconsistente',
  PROGRESO_INCONSISTENTE: 'Progreso inconsistente',
  OTRO: 'Otro',
};

export function CaseStateBadge({ estado }: { estado: ReviewCase['estado'] }) {
  return (
    <StatusBadge
      label={estado === 'PENDIENTE' ? 'Pendiente' : 'Resuelto'}
      tone={estado === 'PENDIENTE' ? 'warning' : 'success'}
    />
  );
}

const stateOptions = [
  { value: 'PENDIENTE', label: 'Pendientes' },
  { value: 'RESUELTO', label: 'Resueltos' },
  { value: '', label: 'Todos' },
];

export function ReviewCasesPage() {
  const [estado, setEstado] = useState('PENDIENTE');
  const list = useCursorList<ReviewCase>(
    moderationKeys.cases,
    '/admin/review-cases',
    estado ? { estado } : {},
  );

  return (
    <div className="stack">
      <PageHeader
        title="Casos de revisión"
        description="Inconsistencias detectadas por la revisión diaria. Detectar un caso no corrige saldos: la corrección es una acción administrativa aparte."
      />
      <SelectField
        label="Estado del caso"
        options={stateOptions}
        value={estado}
        onChange={(event) => setEstado(event.target.value)}
      />
      <ResourceState
        isPending={list.isPending}
        error={list.error}
        onRetry={() => void list.refetch()}
        loadingLabel="Cargando casos"
      >
        {list.items.length === 0 ? (
          <EmptyState title={estado === 'PENDIENTE' ? 'Sin casos pendientes' : 'Sin casos'}>
            <p>No hay casos de revisión con este filtro.</p>
          </EmptyState>
        ) : (
          <>
            <DataTable
              caption="Casos de revisión"
              rows={list.items}
              rowKey={(item) => item.id}
              columns={[
                {
                  id: 'tipo',
                  header: 'Tipo',
                  cell: (item) => (
                    <Link to={`/revision/${item.id}`}>{caseTypeLabels[item.tipo]}</Link>
                  ),
                },
                {
                  id: 'estado',
                  header: 'Estado',
                  cell: (item) => <CaseStateBadge estado={item.estado} />,
                },
                {
                  id: 'detectado',
                  header: 'Detectado',
                  cell: (item) => formatInstant(item.detectadoEn),
                },
                {
                  id: 'resuelto',
                  header: 'Resuelto',
                  cell: (item) =>
                    item.resueltoEn ? formatInstant(item.resueltoEn) : 'Sin resolver',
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

import { useState, type FormEvent } from 'react';
import { formatInstant, toInstant } from '@/shared/api/format';
import { searchStatus, type SearchIntent } from '@/shared/a11y/search-status';
import { useAdminResource, useCursorList } from '@/shared/api/queries';
import { DataTable } from '@/shared/ui/DataTable';
import { Drawer } from '@/shared/ui/Drawer';
import { StatusMessage } from '@/shared/ui/StatusMessage';
import { EmptyState } from '@/shared/ui/EmptyState';
import { LoadMore } from '@/shared/ui/LoadMore';
import { PageHeader } from '@/shared/ui/PageHeader';
import { ResourceState } from '@/shared/ui/ResourceState';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { TextField } from '@/shared/ui/TextField';
import { auditKeys, type AuditEvent } from './api';

const actorLabels: Record<AuditEvent['actorTipo'], string> = {
  JUGADOR: 'Jugador',
  ADMINISTRADOR: 'Administrador',
  SISTEMA: 'Sistema',
  MANTENIMIENTO: 'Mantenimiento',
};

function actorName(event: AuditEvent): string {
  if (event.actorTipo !== 'ADMINISTRADOR') return actorLabels[event.actorTipo];
  return (
    event.administradorNombre?.trim() ||
    (event.administradorId
      ? `Administrador (${event.administradorId})`
      : 'Administrador sin nombre disponible')
  );
}

type Filters = {
  accion: string;
  recursoTipo: string;
  administradorId: string;
  desde: string;
  hasta: string;
};

const emptyFilters: Filters = {
  accion: '',
  recursoTipo: '',
  administradorId: '',
  desde: '',
  hasta: '',
};

function ResultBadge({ resultado }: { resultado: AuditEvent['resultado'] }) {
  return (
    <StatusBadge
      label={resultado === 'CONFIRMADO' ? 'Confirmado' : 'Rechazado'}
      tone={resultado === 'CONFIRMADO' ? 'success' : 'danger'}
    />
  );
}

function cell(value: string | number | boolean | null): string {
  if (value === null) return 'Sin valor';
  return String(value);
}

function EventDetail({ eventId, onClose }: { eventId: string; onClose: () => void }) {
  const query = useAdminResource<AuditEvent>(
    auditKeys.detail(eventId),
    `/admin/audit-events/${encodeURIComponent(eventId)}`,
  );
  const event = query.data?.data ?? null;

  return (
    <Drawer title="Detalle del evento" onClose={onClose}>
      <ResourceState
        isPending={query.isPending}
        error={query.error}
        onRetry={() => void query.refetch()}
        loadingLabel="Cargando evento"
      >
        {event ? (
          <div className="stack">
            <dl className="dl">
              <dt>Acción</dt>
              <dd>{event.accion}</dd>
              <dt>Resultado</dt>
              <dd>
                <ResultBadge resultado={event.resultado} />
              </dd>
              <dt>Actor</dt>
              <dd>{actorName(event)}</dd>
              <dt>Identificador del administrador</dt>
              <dd>{event.administradorId ?? 'No aplica'}</dd>
              <dt>Recurso</dt>
              <dd>
                {event.recursoTipo}
                {event.recursoId ? ` (${event.recursoId})` : ''}
              </dd>
              <dt>Ocurrió</dt>
              <dd>{formatInstant(event.ocurridoEn)}</dd>
              <dt>Se conserva hasta</dt>
              <dd>{formatInstant(event.expiraEn)}</dd>
              <dt>Identificador de solicitud</dt>
              <dd>{event.requestId}</dd>
              <dt>Motivo</dt>
              <dd>{event.motivo ?? 'Sin motivo registrado'}</dd>
            </dl>
            <h3>Cambios</h3>
            {event.cambios.length === 0 ? (
              <p>Sin cambios registrados.</p>
            ) : (
              <DataTable
                caption="Cambios del evento"
                rows={event.cambios}
                rowKey={(change) => change.campo}
                columns={[
                  { id: 'campo', header: 'Campo', cell: (change) => change.campo },
                  { id: 'anterior', header: 'Anterior', cell: (change) => cell(change.anterior) },
                  {
                    id: 'posterior',
                    header: 'Posterior',
                    cell: (change) => cell(change.posterior),
                  },
                ]}
              />
            )}
          </div>
        ) : null}
      </ResourceState>
    </Drawer>
  );
}

function toParams(filters: Filters) {
  return {
    ...(filters.accion.trim() ? { accion: filters.accion.trim() } : {}),
    ...(filters.recursoTipo.trim() ? { recursoTipo: filters.recursoTipo.trim() } : {}),
    ...(filters.administradorId.trim() ? { administradorId: filters.administradorId.trim() } : {}),
    ...(filters.desde ? { desde: toInstant(filters.desde) } : {}),
    ...(filters.hasta ? { hasta: toInstant(filters.hasta) } : {}),
  };
}

export function AuditPage() {
  const [draft, setDraft] = useState<Filters>(emptyFilters);
  const [applied, setApplied] = useState<Filters>(emptyFilters);
  const [selected, setSelected] = useState<string | null>(null);
  const [intent, setIntent] = useState<SearchIntent>(null);
  const list = useCursorList<AuditEvent>(auditKeys.list, '/admin/audit-events', toParams(applied));

  const update = (field: keyof Filters) => (event: { target: { value: string } }) =>
    setDraft((current) => ({ ...current, [field]: event.target.value }));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setApplied(draft);
    setIntent('search');
  };

  return (
    <div className="stack">
      <PageHeader
        title="Auditoría"
        description="Eventos administrativos y del sistema. Es de solo lectura: no se editan, eliminan ni exportan en bloque."
      />
      <form className="toolbar" onSubmit={submit}>
        <TextField label="Acción" value={draft.accion} onChange={update('accion')} />
        <TextField
          label="Tipo de recurso"
          value={draft.recursoTipo}
          onChange={update('recursoTipo')}
        />
        <TextField
          label="Administrador (identificador)"
          value={draft.administradorId}
          onChange={update('administradorId')}
        />
        <TextField
          label="Desde"
          type="datetime-local"
          value={draft.desde}
          onChange={update('desde')}
        />
        <TextField
          label="Hasta"
          type="datetime-local"
          value={draft.hasta}
          onChange={update('hasta')}
        />
        <button type="submit" className="button">
          Aplicar filtros
        </button>
        <button
          type="button"
          className="button button--secondary"
          onClick={() => {
            setDraft(emptyFilters);
            setApplied(emptyFilters);
            setIntent('clear');
          }}
        >
          Limpiar
        </button>
      </form>
      <StatusMessage
        message={searchStatus({
          intent,
          isPending: list.isPending,
          count: list.items.length,
          hasMore: Boolean(list.hasNextPage),
          noun: { singular: 'evento', plural: 'eventos' },
        })}
      />
      <ResourceState
        isPending={list.isPending}
        error={list.error}
        onRetry={() => void list.refetch()}
        loadingLabel="Cargando eventos"
      >
        {list.items.length === 0 ? (
          <EmptyState title="Sin eventos">
            <p>No hay eventos de auditoría con estos filtros.</p>
          </EmptyState>
        ) : (
          <>
            <DataTable
              caption="Eventos de auditoría"
              rows={list.items}
              rowKey={(event) => event.id}
              columns={[
                { id: 'fecha', header: 'Fecha', cell: (event) => formatInstant(event.ocurridoEn) },
                { id: 'accion', header: 'Acción', cell: (event) => event.accion },
                { id: 'recurso', header: 'Recurso', cell: (event) => event.recursoTipo },
                { id: 'actor', header: 'Actor', cell: (event) => actorName(event) },
                {
                  id: 'resultado',
                  header: 'Resultado',
                  cell: (event) => <ResultBadge resultado={event.resultado} />,
                },
                {
                  id: 'detalle',
                  header: 'Detalle',
                  cell: (event) => (
                    <button
                      type="button"
                      className="button button--secondary"
                      onClick={() => setSelected(event.id)}
                    >
                      Ver detalle
                      <span className="visually-hidden">
                        {' '}
                        del evento {event.accion} del {formatInstant(event.ocurridoEn)}
                      </span>
                    </button>
                  ),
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
      {selected ? <EventDetail eventId={selected} onClose={() => setSelected(null)} /> : null}
    </div>
  );
}

import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { searchStatus, type SearchIntent } from '@/shared/a11y/search-status';
import { useCursorList } from '@/shared/api/queries';
import { formatInstant } from '@/shared/api/format';
import { DataTable } from '@/shared/ui/DataTable';
import { StatusMessage } from '@/shared/ui/StatusMessage';
import { EmptyState } from '@/shared/ui/EmptyState';
import { LoadMore } from '@/shared/ui/LoadMore';
import { PageHeader } from '@/shared/ui/PageHeader';
import { ResourceState } from '@/shared/ui/ResourceState';
import { SelectField } from '@/shared/ui/SelectField';
import { TextField } from '@/shared/ui/TextField';
import { playerKeys, type PlayerSummary } from './api';
import { AccountStatusBadge, accountStatusOptions } from './player-status';

export function PlayersPage() {
  const [draft, setDraft] = useState('');
  const [draftStatus, setDraftStatus] = useState('');
  const [filters, setFilters] = useState({ q: '', estado: '' });
  const [intent, setIntent] = useState<SearchIntent>(null);
  const list = useCursorList<PlayerSummary>(playerKeys.list, '/admin/players', {
    ...(filters.q ? { q: filters.q } : {}),
    ...(filters.estado ? { estado: filters.estado } : {}),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setFilters({ q: draft.trim(), estado: draftStatus });
    setIntent('search');
  };

  const filtered = filters.q !== '' || filters.estado !== '';

  return (
    <div className="stack">
      <PageHeader
        title="Jugadores"
        description="Datos mínimos de las cuentas. Los datos personales se consultan solo desde el expediente, con motivo auditado."
      />
      <form role="search" className="toolbar" onSubmit={submit}>
        <TextField
          label="Buscar jugador"
          type="search"
          maxLength={120}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <SelectField
          label="Estado de la cuenta"
          options={accountStatusOptions}
          value={draftStatus}
          onChange={(event) => setDraftStatus(event.target.value)}
        />
        <button type="submit" className="button button--secondary">
          Buscar
        </button>
        {filtered ? (
          <button
            type="button"
            className="button button--secondary"
            onClick={() => {
              setDraft('');
              setDraftStatus('');
              setFilters({ q: '', estado: '' });
              setIntent('clear');
            }}
          >
            Limpiar
          </button>
        ) : null}
      </form>
      <StatusMessage
        message={searchStatus({
          intent,
          isPending: list.isPending,
          count: list.items.length,
          hasMore: Boolean(list.hasNextPage),
          noun: { singular: 'jugador', plural: 'jugadores' },
        })}
      />
      <ResourceState
        isPending={list.isPending}
        error={list.error}
        onRetry={() => void list.refetch()}
        loadingLabel="Cargando jugadores"
      >
        {list.items.length === 0 ? (
          <EmptyState title={filtered ? 'Sin resultados' : 'Aún no hay jugadores'}>
            <p>
              {filtered
                ? 'Ningún jugador coincide con la búsqueda.'
                : 'Cuando existan cuentas de jugador aparecerán aquí.'}
            </p>
          </EmptyState>
        ) : (
          <>
            <DataTable
              caption="Jugadores"
              rows={list.items}
              rowKey={(player) => player.id}
              columns={[
                {
                  id: 'nombre',
                  header: 'Jugador',
                  cell: (player) => (
                    <Link to={`/jugadores/${player.id}`}>{player.nombreVisible}</Link>
                  ),
                },
                {
                  id: 'estado',
                  header: 'Estado',
                  cell: (player) => <AccountStatusBadge estado={player.estado} />,
                },
                {
                  id: 'creada',
                  header: 'Cuenta creada',
                  cell: (player) => formatInstant(player.creadaEn),
                },
              ]}
            />
            <LoadMore
              hasMore={list.hasNextPage}
              isLoading={list.isFetchingNextPage}
              count={list.items.length}
              onLoadMore={() => void list.fetchNextPage()}
            />
          </>
        )}
      </ResourceState>
    </div>
  );
}

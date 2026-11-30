import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useCursorList } from '@/shared/api/queries';
import { DataTable } from '@/shared/ui/DataTable';
import { EmptyState } from '@/shared/ui/EmptyState';
import { LoadMore } from '@/shared/ui/LoadMore';
import { PageHeader } from '@/shared/ui/PageHeader';
import { ResourceState } from '@/shared/ui/ResourceState';
import { TextField } from '@/shared/ui/TextField';
import { termKeys, type AdminTerm } from './api';
import { TermStatusBadge } from './term-status';

export function TermsPage() {
  const [draft, setDraft] = useState('');
  const [search, setSearch] = useState('');
  const query = search.trim();
  const list = useCursorList<AdminTerm>(termKeys.list, '/admin/terms', query ? { q: query } : {});

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setSearch(draft);
  };

  return (
    <div className="stack">
      <PageHeader
        title="Diccionario"
        description="Términos del diccionario con su estado de publicación."
        actions={
          <Link className="button" to="/diccionario/nuevo">
            Nuevo término
          </Link>
        }
      />
      <form role="search" className="toolbar" onSubmit={submit}>
        <TextField
          label="Buscar término"
          type="search"
          maxLength={120}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <button type="submit" className="button button--secondary">
          Buscar
        </button>
        {search ? (
          <button
            type="button"
            className="button button--secondary"
            onClick={() => {
              setDraft('');
              setSearch('');
            }}
          >
            Limpiar
          </button>
        ) : null}
      </form>
      <ResourceState
        isPending={list.isPending}
        error={list.error}
        onRetry={() => void list.refetch()}
        loadingLabel="Cargando términos"
      >
        {list.items.length === 0 ? (
          <EmptyState title={query ? 'Sin resultados' : 'Aún no hay términos'}>
            <p>
              {query
                ? 'Ningún término coincide con la búsqueda.'
                : 'Crea el primer término con el botón Nuevo término.'}
            </p>
          </EmptyState>
        ) : (
          <>
            <DataTable
              caption="Términos"
              rows={list.items}
              rowKey={(term) => term.id}
              columns={[
                {
                  id: 'nombre',
                  header: 'Término',
                  cell: (term) => <Link to={`/diccionario/${term.id}`}>{term.nombre}</Link>,
                },
                { id: 'categoria', header: 'Categoría', cell: (term) => term.categoria },
                {
                  id: 'estado',
                  header: 'Estado',
                  cell: (term) => <TermStatusBadge estado={term.estado} />,
                },
                {
                  id: 'cambios',
                  header: 'Cambios',
                  cell: (term) => (term.tieneCambiosSinPublicar ? 'Sin publicar' : 'Al día'),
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

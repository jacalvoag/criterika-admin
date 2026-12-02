import { useId, useState, type FormEvent } from 'react';
import { searchStatus, type SearchIntent } from '@/shared/a11y/search-status';
import { useCursorList } from '@/shared/api/queries';
import { StatusMessage } from '@/shared/ui/StatusMessage';
import { joinIds } from '@/shared/ui/field-description';
import { ErrorNotice } from '@/shared/ui/ErrorNotice';
import { LoadMore } from '@/shared/ui/LoadMore';
import { TextField } from '@/shared/ui/TextField';
import { describeError } from '@/shared/http/describe-error';
import { termKeys, type AdminTerm } from './api';
import { TermStatusBadge } from './term-status';

type TermPickerProps = {
  legend: string;
  selected: readonly string[];
  onChange: (ids: string[]) => void;
  max?: number;
  error?: string;
};

export function TermPicker({ legend, selected, onChange, max = 100, error }: TermPickerProps) {
  const countId = useId();
  const errorId = useId();
  const [draft, setDraft] = useState('');
  const [search, setSearch] = useState('');
  const [intent, setIntent] = useState<SearchIntent>(null);
  const query = search.trim();
  const list = useCursorList<AdminTerm>(termKeys.list, '/admin/terms', {
    limit: 100,
    ...(query ? { q: query } : {}),
  });

  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    setSearch(draft);
    setIntent('search');
  };

  const toggle = (id: string) => {
    onChange(selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id]);
  };

  const loadedIds = new Set(list.items.map((term) => term.id));
  const hidden = selected.filter((id) => !loadedIds.has(id));

  return (
    <fieldset className="field" aria-describedby={joinIds(countId, error && errorId)}>
      <legend className="field__label">{legend}</legend>
      <p id={countId} role="status" className="field__hint">
        {selected.length} de {max} términos seleccionados.
      </p>
      <div role="search" className="toolbar">
        <TextField
          label="Buscar términos"
          type="search"
          maxLength={120}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              submit(event);
            }
          }}
        />
        <button type="button" className="button button--secondary" onClick={() => submit()}>
          Buscar
        </button>
      </div>
      <StatusMessage
        message={searchStatus({
          intent,
          isPending: list.isPending,
          count: list.items.length,
          hasMore: Boolean(list.hasNextPage),
          noun: { singular: 'término', plural: 'términos' },
        })}
      />
      {list.error ? <ErrorNotice error={describeError(list.error)} /> : null}
      {list.isPending ? <p role="status">Cargando términos…</p> : null}
      <ul className="checklist">
        {list.items.map((term) => (
          <li key={term.id}>
            <label>
              <input
                type="checkbox"
                checked={selected.includes(term.id)}
                onChange={() => toggle(term.id)}
              />{' '}
              {term.nombre} <span className="field__hint">({term.categoria})</span>{' '}
              <TermStatusBadge estado={term.estado} />
            </label>
          </li>
        ))}
        {hidden.map((id) => (
          <li key={id}>
            <label>
              <input type="checkbox" checked onChange={() => toggle(id)} /> Término seleccionado
              fuera de la búsqueda actual <span className="field__hint">({id.slice(0, 8)})</span>
            </label>
          </li>
        ))}
      </ul>
      <LoadMore
        hasMore={list.hasNextPage}
        isLoading={list.isFetchingNextPage}
        count={list.items.length}
        onLoadMore={() => void list.fetchNextPage()}
      />
      {error ? (
        <span id={errorId} className="field__error">
          {error}
        </span>
      ) : null}
    </fieldset>
  );
}

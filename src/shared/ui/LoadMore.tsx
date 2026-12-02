import { useEffect, useState } from 'react';

type LoadMoreProps = {
  hasMore: boolean;
  isLoading: boolean;
  onLoadMore: () => void;
  label?: string;
  count?: number;
};

export function LoadMore({
  hasMore,
  isLoading,
  onLoadMore,
  label = 'Cargar más',
  count,
}: LoadMoreProps) {
  const [requested, setRequested] = useState(false);
  const [doneElement, setDoneElement] = useState<HTMLParagraphElement | null>(null);
  const finished = requested && !hasMore && !isLoading;

  useEffect(() => {
    if (finished) doneElement?.focus();
  }, [finished, doneElement]);

  const settledMessage =
    requested && !isLoading
      ? hasMore
        ? `Se cargaron más resultados${count === undefined ? '' : `. Ahora hay ${count}`}.`
        : `Se cargaron todos los resultados${count === undefined ? '' : `. Hay ${count}`}.`
      : '';

  return (
    <div>
      <p role="status" className="visually-hidden">
        {isLoading ? 'Cargando más resultados…' : settledMessage}
      </p>
      {hasMore ? (
        <p>
          <button
            type="button"
            className="button button--secondary"
            aria-disabled={isLoading}
            onClick={() => {
              if (isLoading) return;
              setRequested(true);
              onLoadMore();
            }}
          >
            {isLoading ? 'Cargando…' : label}
          </button>
        </p>
      ) : finished ? (
        <p ref={setDoneElement} tabIndex={-1} className="field__hint">
          Se cargaron todos los resultados.
        </p>
      ) : null}
    </div>
  );
}

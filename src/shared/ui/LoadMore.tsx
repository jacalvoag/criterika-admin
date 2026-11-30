type LoadMoreProps = {
  hasMore: boolean;
  isLoading: boolean;
  onLoadMore: () => void;
};

export function LoadMore({ hasMore, isLoading, onLoadMore }: LoadMoreProps) {
  if (!hasMore) return null;
  return (
    <p>
      <button
        type="button"
        className="button button--secondary"
        onClick={onLoadMore}
        disabled={isLoading}
      >
        {isLoading ? 'Cargando…' : 'Cargar más'}
      </button>
    </p>
  );
}

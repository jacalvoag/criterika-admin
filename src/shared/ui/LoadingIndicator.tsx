type LoadingIndicatorProps = {
  label?: string;
};

export function LoadingIndicator({ label = 'Cargando' }: LoadingIndicatorProps) {
  return (
    <p role="status" className="loading">
      <span className="loading__spinner" aria-hidden="true" />
      {label}…
    </p>
  );
}

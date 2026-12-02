import type { ErrorDescription } from '@/shared/http/describe-error';

type ErrorNoticeProps = {
  error: ErrorDescription;
  onRetry?: () => void;
};

export function ErrorNotice({ error, onRetry }: ErrorNoticeProps) {
  return (
    <div role="alert" className="notice notice--error">
      <p className="notice__title">{error.title}</p>
      <p>{error.detail}</p>
      {error.fieldIssues.length > 0 ? (
        <ul>
          {error.fieldIssues.map((issue, position) => (
            <li key={`${position}-${issue.message}`}>{issue.message}</li>
          ))}
        </ul>
      ) : null}
      {error.outcomeUncertain ? (
        <p>
          El resultado de la operación es incierto. Consulta el estado del recurso antes de repetir
          la acción.
        </p>
      ) : null}
      {error.retryAfterSeconds !== null ? (
        <p>Puedes reintentar en {error.retryAfterSeconds} segundos.</p>
      ) : null}
      {error.requestId ? <p className="notice__meta">Referencia: {error.requestId}</p> : null}
      {onRetry && error.retryable ? (
        <button type="button" className="button button--secondary" onClick={onRetry}>
          Reintentar
        </button>
      ) : null}
    </div>
  );
}

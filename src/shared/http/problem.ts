export type FieldIssue = {
  path: string;
  code: string;
  message: string;
};

export type ProblemBody = {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  code?: string;
  requestId?: string;
  errors?: FieldIssue[];
};

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly title: string;
  readonly detail: string;
  readonly requestId: string | null;
  readonly fieldIssues: FieldIssue[];
  readonly retryAfterSeconds: number | null;

  constructor(init: {
    status: number;
    code?: string;
    title?: string;
    detail?: string;
    requestId?: string | null;
    fieldIssues?: FieldIssue[];
    retryAfterSeconds?: number | null;
  }) {
    super(init.detail || init.title || `HTTP ${init.status}`);
    this.name = 'ApiError';
    this.status = init.status;
    this.code = init.code ?? 'UNKNOWN';
    this.title = init.title ?? '';
    this.detail = init.detail ?? '';
    this.requestId = init.requestId ?? null;
    this.fieldIssues = init.fieldIssues ?? [];
    this.retryAfterSeconds = init.retryAfterSeconds ?? null;
  }
}

export class NetworkError extends Error {
  readonly outcomeUncertain: boolean;

  constructor(outcomeUncertain: boolean) {
    super('No se pudo completar la conexión con el servidor.');
    this.name = 'NetworkError';
    this.outcomeUncertain = outcomeUncertain;
  }
}

export class ContractError extends Error {
  constructor(readonly operation: string) {
    super(`La respuesta de ${operation} no coincide con el contrato.`);
    this.name = 'ContractError';
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function isNetworkError(error: unknown): error is NetworkError {
  return error instanceof NetworkError;
}

function parseRetryAfter(value: string | null): number | null {
  if (!value) return null;
  const seconds = Number.parseInt(value, 10);
  return Number.isFinite(seconds) && seconds >= 0 ? seconds : null;
}

function isFieldIssue(value: unknown): value is FieldIssue {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.path === 'string' &&
    typeof candidate.code === 'string' &&
    typeof candidate.message === 'string'
  );
}

export async function problemFromResponse(response: Response): Promise<ApiError> {
  let body: ProblemBody = {};
  const contentType = response.headers.get('content-type') ?? '';

  if (contentType.includes('json')) {
    try {
      const parsed: unknown = await response.json();
      if (typeof parsed === 'object' && parsed !== null) body = parsed as ProblemBody;
    } catch {
      body = {};
    }
  }

  return new ApiError({
    status: response.status,
    code: typeof body.code === 'string' ? body.code : undefined,
    title: typeof body.title === 'string' ? body.title : undefined,
    detail: typeof body.detail === 'string' ? body.detail : undefined,
    requestId:
      typeof body.requestId === 'string' ? body.requestId : response.headers.get('x-request-id'),
    fieldIssues: Array.isArray(body.errors) ? body.errors.filter(isFieldIssue) : [],
    retryAfterSeconds: parseRetryAfter(response.headers.get('retry-after')),
  });
}

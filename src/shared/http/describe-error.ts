import { ContractError, isApiError, isNetworkError, type FieldIssue } from './problem';

export type ErrorKind =
  | 'network'
  | 'unauthorized'
  | 'reauthentication'
  | 'forbidden'
  | 'notFound'
  | 'conflict'
  | 'preconditionFailed'
  | 'preconditionRequired'
  | 'validation'
  | 'rateLimited'
  | 'unavailable'
  | 'server'
  | 'unknown';

export type ErrorDescription = {
  kind: ErrorKind;
  title: string;
  detail: string;
  requestId: string | null;
  retryAfterSeconds: number | null;
  fieldIssues: FieldIssue[];
  retryable: boolean;
  outcomeUncertain: boolean;
};

const fallbackCopy: Record<ErrorKind, { title: string; detail: string }> = {
  network: {
    title: 'Sin conexión con el servidor',
    detail: 'Revisa tu conexión e inténtalo de nuevo.',
  },
  unauthorized: {
    title: 'Sesión no válida',
    detail: 'Tu sesión venció o ya no es válida. Inicia sesión de nuevo.',
  },
  reauthentication: {
    title: 'Confirma tu identidad',
    detail: 'Esta acción exige confirmar tu contraseña de nuevo.',
  },
  forbidden: {
    title: 'Acción no permitida',
    detail: 'Tu cuenta no tiene permiso para realizar esta acción.',
  },
  notFound: {
    title: 'Recurso no encontrado',
    detail: 'El recurso solicitado no existe o ya no está disponible.',
  },
  conflict: {
    title: 'Conflicto con el estado actual',
    detail: 'La operación no puede completarse con el estado actual del recurso.',
  },
  preconditionFailed: {
    title: 'El recurso cambió',
    detail: 'Otra persona o proceso modificó este recurso. Recárgalo y revisa antes de reenviar.',
  },
  preconditionRequired: {
    title: 'Falta la versión del recurso',
    detail: 'Recarga el recurso para obtener su versión vigente.',
  },
  validation: {
    title: 'Datos no válidos',
    detail: 'Corrige los campos señalados e inténtalo de nuevo.',
  },
  rateLimited: {
    title: 'Demasiados intentos',
    detail: 'Espera un momento antes de volver a intentarlo.',
  },
  unavailable: {
    title: 'Servicio no disponible',
    detail: 'El servicio no está disponible por ahora. Inténtalo más tarde.',
  },
  server: {
    title: 'Error del servidor',
    detail: 'Ocurrió un error inesperado. Inténtalo de nuevo.',
  },
  unknown: {
    title: 'Error inesperado',
    detail: 'No se pudo completar la operación.',
  },
};

const reauthenticationCodes = new Set(['REAUTHENTICATION_REQUIRED']);

function kindForStatus(status: number, code: string): ErrorKind {
  if (reauthenticationCodes.has(code)) return 'reauthentication';
  if (status === 401) return 'unauthorized';
  if (status === 403) return 'forbidden';
  if (status === 404) return 'notFound';
  if (status === 409) return 'conflict';
  if (status === 412) return 'preconditionFailed';
  if (status === 428) return 'preconditionRequired';
  if (status === 400 || status === 422) return 'validation';
  if (status === 429) return 'rateLimited';
  if (status === 503) return 'unavailable';
  if (status >= 500) return 'server';
  return 'unknown';
}

export function describeError(error: unknown): ErrorDescription {
  if (isNetworkError(error)) {
    return {
      kind: 'network',
      ...fallbackCopy.network,
      requestId: null,
      retryAfterSeconds: null,
      fieldIssues: [],
      retryable: true,
      outcomeUncertain: error.outcomeUncertain,
    };
  }

  if (isApiError(error)) {
    const kind = kindForStatus(error.status, error.code);
    const copy = fallbackCopy[kind];
    return {
      kind,
      title: copy.title,
      detail: error.detail || copy.detail,
      requestId: error.requestId,
      retryAfterSeconds: error.retryAfterSeconds,
      fieldIssues: error.fieldIssues,
      retryable: kind === 'rateLimited' || kind === 'unavailable' || kind === 'server',
      outcomeUncertain: false,
    };
  }

  if (error instanceof ContractError) {
    return {
      kind: 'server',
      title: 'Respuesta inesperada del servidor',
      detail: 'El servidor respondió con un formato distinto al contrato. Avisa al equipo técnico.',
      requestId: null,
      retryAfterSeconds: null,
      fieldIssues: [],
      retryable: false,
      outcomeUncertain: false,
    };
  }

  return {
    kind: 'unknown',
    ...fallbackCopy.unknown,
    requestId: null,
    retryAfterSeconds: null,
    fieldIssues: [],
    retryable: false,
    outcomeUncertain: false,
  };
}

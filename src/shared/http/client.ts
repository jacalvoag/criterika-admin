import { env } from '@/config/env';
import { getAuthBridge } from './auth-bridge';
import { NetworkError, problemFromResponse } from './problem';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type AuthMode = 'bearer' | 'refresh-cookie' | 'none';

export type QueryValue = string | number | boolean | null | undefined;

export type RequestOptions = {
  path: string;
  method?: HttpMethod;
  query?: Record<string, QueryValue>;
  body?: unknown;
  formData?: FormData;
  auth?: AuthMode;
  idempotencyKey?: string;
  ifMatch?: string;
  signal?: AbortSignal;
  withCredentials?: boolean;
  expect?: 'json' | 'blob' | 'none';
};

export type ApiResponse<T> = {
  data: T;
  status: number;
  etag: string | null;
  requestId: string | null;
  replayed: boolean;
  serverDate: Date | null;
};

export const CSRF_HEADER = 'X-CSRF-Guard';

function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  const search = new URLSearchParams();

  if (query) {
    for (const [name, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === '') continue;
      search.set(name, String(value));
    }
  }

  const suffix = search.size > 0 ? `?${search.toString()}` : '';
  return `${env.apiBaseUrl}${normalized}${suffix}`;
}

function buildHeaders(options: RequestOptions, accessToken: string | null): Headers {
  const headers = new Headers();
  headers.set('Accept', 'application/json, application/problem+json');

  if (options.body !== undefined && !options.formData) {
    headers.set('Content-Type', 'application/json');
  }

  if (options.idempotencyKey) headers.set('Idempotency-Key', options.idempotencyKey);
  if (options.ifMatch) headers.set('If-Match', options.ifMatch);

  if (options.auth === 'refresh-cookie') headers.set(CSRF_HEADER, '1');
  if ((options.auth ?? 'bearer') === 'bearer' && accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  return headers;
}

function buildBody(options: RequestOptions): BodyInit | undefined {
  if (options.formData) return options.formData;
  if (options.body === undefined) return undefined;
  return JSON.stringify(options.body);
}

async function send(options: RequestOptions, accessToken: string | null): Promise<Response> {
  const method = options.method ?? 'GET';
  const auth = options.auth ?? 'bearer';

  try {
    return await fetch(buildUrl(options.path, options.query), {
      method,
      headers: buildHeaders(options, accessToken),
      body: buildBody(options),
      credentials: auth === 'refresh-cookie' || options.withCredentials ? 'include' : 'same-origin',
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
      signal: options.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new NetworkError(method !== 'GET');
  }
}

function parseServerDate(value: string | null): Date | null {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

async function readData<T>(response: Response, expect: RequestOptions['expect']): Promise<T> {
  if (response.status === 204 || expect === 'none') return undefined as T;
  if (expect === 'blob') return (await response.blob()) as T;
  return (await response.json()) as T;
}

export async function apiRequest<T = void>(options: RequestOptions): Promise<ApiResponse<T>> {
  const auth = options.auth ?? 'bearer';
  const bridge = getAuthBridge();

  let response = await send(options, auth === 'bearer' ? bridge.getAccessToken() : null);

  if (response.status === 401 && auth === 'bearer') {
    const renewedToken = await bridge.refreshAccess();
    if (renewedToken) {
      response = await send(options, renewedToken);
    }
    if (response.status === 401) {
      bridge.handleSessionLost('unauthorized');
    }
  }

  if (!response.ok) throw await problemFromResponse(response);

  return {
    data: await readData<T>(response, options.expect),
    status: response.status,
    etag: response.headers.get('etag'),
    requestId: response.headers.get('x-request-id'),
    replayed: response.headers.get('idempotency-replayed') === 'true',
    serverDate: parseServerDate(response.headers.get('date')),
  };
}

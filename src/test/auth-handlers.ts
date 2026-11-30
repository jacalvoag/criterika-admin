import { http, HttpResponse } from 'msw';
import type { AdminSession } from '@/features/auth/schemas';

export const base = 'http://api.test/api/v1';

export const ADMIN_ID = '0a1b2c3d-0000-4000-8000-00000000a001';
export const OTHER_ADMIN_ID = '0a1b2c3d-0000-4000-8000-00000000a002';
export const CHALLENGE_ID = '0a1b2c3d-0000-4000-8000-00000000c001';

export function adminSession(
  overrides: { id?: string; nombre?: string; token?: string; accessExpiresIn?: number } = {},
): AdminSession {
  return {
    accessToken: overrides.token ?? 'token-de-prueba-'.padEnd(40, 'x'),
    tokenType: 'Bearer',
    accessExpiresIn: overrides.accessExpiresIn ?? 900,
    sessionExpiresAt: '2026-12-01T06:00:00Z',
    sessionId: '0a1b2c3d-0000-4000-8000-00000000b001',
    administrador: {
      id: overrides.id ?? ADMIN_ID,
      nombre: overrides.nombre ?? 'Admin de prueba',
      rol: 'ADMINISTRADOR',
    },
  };
}

export function challenge(overrides: { reenvioEn?: string; expiraEn?: string } = {}) {
  return {
    id: CHALLENGE_ID,
    expiraEn: overrides.expiraEn ?? new Date(Date.now() + 600_000).toISOString(),
    reenvioDisponibleEn: overrides.reenvioEn ?? new Date(Date.now() + 60_000).toISOString(),
    vigenciaSegundos: 600,
    maximoIntentos: 5,
  };
}

export function problem(
  status: number,
  code: string,
  extra: { detail?: string; errors?: unknown[]; retryAfter?: number } = {},
) {
  const headers: Record<string, string> = { 'Content-Type': 'application/problem+json' };
  if (extra.retryAfter) headers['Retry-After'] = String(extra.retryAfter);
  return HttpResponse.json(
    {
      type: 'https://api.test/problems/x',
      title: 'Problema',
      status,
      detail: extra.detail ?? 'Detalle del servidor',
      code,
      requestId: '11111111-1111-4111-8111-111111111111',
      ...(extra.errors ? { errors: extra.errors } : {}),
    },
    { status, headers },
  );
}

export const anonymousRefresh = http.post(`${base}/admin/auth/refresh`, () =>
  problem(401, 'AUTHENTICATION_REQUIRED'),
);

export function authenticatedRefresh(session = adminSession()) {
  return http.post(`${base}/admin/auth/refresh`, () => HttpResponse.json(session));
}

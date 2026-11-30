import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { mockServer } from '@/test/server';
import { configureAuthBridge } from './auth-bridge';
import { apiRequest } from './client';
import { ApiError, NetworkError } from './problem';

const base = 'http://api.test/api/v1';

function problem(status: number, code: string, extra: Record<string, unknown> = {}) {
  return HttpResponse.json(
    {
      type: 'https://api.test/problems/x',
      title: 'Problema',
      status,
      detail: 'Detalle del servidor',
      code,
      requestId: '11111111-1111-4111-8111-111111111111',
      ...extra,
    },
    { status, headers: { 'Content-Type': 'application/problem+json' } },
  );
}

describe('apiRequest (servidor simulado)', () => {
  it('envía Bearer, Accept y no guarda cookies para peticiones normales', async () => {
    let seen: Headers | null = null;
    mockServer.use(
      http.get(`${base}/admin/me`, ({ request }) => {
        seen = request.headers;
        return HttpResponse.json({ id: 'a' }, { headers: { ETag: '"v3"', 'X-Request-Id': 'r1' } });
      }),
    );
    configureAuthBridge({
      getAccessToken: () => 'token-de-prueba',
      refreshAccess: () => Promise.resolve(null),
      handleSessionLost: () => undefined,
    });

    const response = await apiRequest<{ id: string }>({ path: '/admin/me' });

    expect(seen).not.toBeNull();
    expect(seen!.get('authorization')).toBe('Bearer token-de-prueba');
    expect(seen!.get('accept')).toContain('application/problem+json');
    expect(response.etag).toBe('"v3"');
    expect(response.requestId).toBe('r1');
  });

  it('construye la consulta omitiendo valores vacíos', async () => {
    let url = '';
    mockServer.use(
      http.get(`${base}/admin/units`, ({ request }) => {
        url = request.url;
        return HttpResponse.json({});
      }),
    );

    await apiRequest({ path: '/admin/units', query: { limit: 20, cursor: undefined, q: '' } });

    expect(url).toBe(`${base}/admin/units?limit=20`);
  });

  it('envía Idempotency-Key, If-Match y cuerpo JSON', async () => {
    let seen: Headers | null = null;
    let body: unknown = null;
    mockServer.use(
      http.patch(`${base}/admin/units/u1`, async ({ request }) => {
        seen = request.headers;
        body = await request.json();
        return HttpResponse.json({ ok: true });
      }),
    );

    await apiRequest({
      path: '/admin/units/u1',
      method: 'PATCH',
      body: { nombre: 'Unidad' },
      idempotencyKey: '22222222-2222-4222-8222-222222222222',
      ifMatch: '"v2"',
    });

    expect(seen!.get('idempotency-key')).toBe('22222222-2222-4222-8222-222222222222');
    expect(seen!.get('if-match')).toBe('"v2"');
    expect(seen!.get('content-type')).toBe('application/json');
    expect(body).toEqual({ nombre: 'Unidad' });
  });

  it('no fuerza Content-Type cuando el cuerpo es multipart', async () => {
    let contentType: string | null = null;
    mockServer.use(
      http.post(`${base}/admin/media`, ({ request }) => {
        contentType = request.headers.get('content-type');
        return HttpResponse.json({}, { status: 201 });
      }),
    );
    const form = new FormData();
    form.set('archivo', new Blob(['x'], { type: 'image/png' }), 'x.png');

    await apiRequest({ path: '/admin/media', method: 'POST', formData: form });

    expect(contentType).toMatch(/^multipart\/form-data; boundary=/);
  });

  it('añade X-CSRF-Guard en las operaciones con cookie de refresh y no envía Bearer', async () => {
    let seen: Headers | null = null;
    mockServer.use(
      http.post(`${base}/admin/auth/refresh`, ({ request }) => {
        seen = request.headers;
        return HttpResponse.json({ ok: true });
      }),
    );
    configureAuthBridge({
      getAccessToken: () => 'no-debe-enviarse',
      refreshAccess: () => Promise.resolve(null),
      handleSessionLost: () => undefined,
    });

    await apiRequest({
      path: '/admin/auth/refresh',
      method: 'POST',
      auth: 'refresh-cookie',
      idempotencyKey: '33333333-3333-4333-8333-333333333333',
    });

    expect(seen!.get('x-csrf-guard')).toBe('1');
    expect(seen!.get('authorization')).toBeNull();
  });

  it('convierte problem+json en ApiError con errores por campo y Retry-After', async () => {
    mockServer.use(
      http.post(`${base}/admin/units`, () =>
        HttpResponse.json(
          {
            type: 'https://api.test/problems/validation',
            title: 'Validación',
            status: 422,
            detail: 'Revisa los campos',
            code: 'INVALID_REQUEST',
            requestId: '44444444-4444-4444-8444-444444444444',
            errors: [{ path: 'nombre', code: 'REQUIRED', message: 'Obligatorio' }],
          },
          {
            status: 422,
            headers: { 'Content-Type': 'application/problem+json', 'Retry-After': '7' },
          },
        ),
      ),
    );

    const error = await apiRequest({ path: '/admin/units', method: 'POST', body: {} }).catch(
      (caught: unknown) => caught,
    );

    expect(error).toBeInstanceOf(ApiError);
    const apiError = error as ApiError;
    expect(apiError.status).toBe(422);
    expect(apiError.code).toBe('INVALID_REQUEST');
    expect(apiError.fieldIssues).toEqual([
      { path: 'nombre', code: 'REQUIRED', message: 'Obligatorio' },
    ]);
    expect(apiError.retryAfterSeconds).toBe(7);
  });

  it('ante 401 renueva una vez y reintenta con la misma Idempotency-Key', async () => {
    const keys: Array<string | null> = [];
    const tokens: Array<string | null> = [];
    mockServer.use(
      http.post(`${base}/admin/units`, ({ request }) => {
        keys.push(request.headers.get('idempotency-key'));
        tokens.push(request.headers.get('authorization'));
        if (tokens.length === 1) return problem(401, 'AUTHENTICATION_REQUIRED');
        return HttpResponse.json({ id: 'u1' }, { status: 201 });
      }),
    );
    const refreshAccess = vi.fn(() => Promise.resolve('token-nuevo'));
    configureAuthBridge({
      getAccessToken: () => 'token-viejo',
      refreshAccess,
      handleSessionLost: () => undefined,
    });

    const response = await apiRequest({
      path: '/admin/units',
      method: 'POST',
      body: { nombre: 'A' },
      idempotencyKey: '55555555-5555-4555-8555-555555555555',
    });

    expect(response.status).toBe(201);
    expect(refreshAccess).toHaveBeenCalledTimes(1);
    expect(keys).toEqual([
      '55555555-5555-4555-8555-555555555555',
      '55555555-5555-4555-8555-555555555555',
    ]);
    expect(tokens).toEqual(['Bearer token-viejo', 'Bearer token-nuevo']);
  });

  it('si la renovación falla informa la pérdida de sesión y propaga el 401', async () => {
    mockServer.use(http.get(`${base}/admin/me`, () => problem(401, 'SESSION_EXPIRED')));
    const handleSessionLost = vi.fn();
    configureAuthBridge({
      getAccessToken: () => 'token',
      refreshAccess: () => Promise.resolve(null),
      handleSessionLost,
    });

    await expect(apiRequest({ path: '/admin/me' })).rejects.toMatchObject({ status: 401 });
    expect(handleSessionLost).toHaveBeenCalledWith('unauthorized');
  });

  it('no intenta renovar cuando el 401 llega en una operación sin Bearer', async () => {
    mockServer.use(
      http.post(`${base}/admin/auth/challenges`, () => problem(401, 'INVALID_CREDENTIALS')),
    );
    const refreshAccess = vi.fn(() => Promise.resolve('x'));
    configureAuthBridge({
      getAccessToken: () => null,
      refreshAccess,
      handleSessionLost: () => undefined,
    });

    await expect(
      apiRequest({ path: '/admin/auth/challenges', method: 'POST', auth: 'none', body: {} }),
    ).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });
    expect(refreshAccess).not.toHaveBeenCalled();
  });

  it('marca el resultado como incierto cuando una escritura pierde la conexión', async () => {
    mockServer.use(http.post(`${base}/admin/units`, () => HttpResponse.error()));

    const error = await apiRequest({ path: '/admin/units', method: 'POST', body: {} }).catch(
      (caught: unknown) => caught,
    );

    expect(error).toBeInstanceOf(NetworkError);
    expect((error as NetworkError).outcomeUncertain).toBe(true);
  });

  it('una lectura sin conexión no se marca como incierta', async () => {
    mockServer.use(http.get(`${base}/admin/units`, () => HttpResponse.error()));

    const error = await apiRequest({ path: '/admin/units' }).catch((caught: unknown) => caught);

    expect((error as NetworkError).outcomeUncertain).toBe(false);
  });

  it('acepta 204 sin cuerpo', async () => {
    mockServer.use(
      http.delete(`${base}/admin/terms/t1`, () => new HttpResponse(null, { status: 204 })),
    );

    const response = await apiRequest({ path: '/admin/terms/t1', method: 'DELETE' });

    expect(response.status).toBe(204);
    expect(response.data).toBeUndefined();
  });
});

describe('apiRequest (opciones de navegador)', () => {
  it('lee la fecha del servidor para corregir relojes locales desfasados', async () => {
    mockServer.use(
      http.get(`${base}/admin/me`, () =>
        HttpResponse.json({}, { headers: { Date: 'Mon, 30 Nov 2026 18:00:00 GMT' } }),
      ),
    );

    const response = await apiRequest({ path: '/admin/me' });

    expect(response.serverDate?.toISOString()).toBe('2026-11-30T18:00:00.000Z');
  });
});

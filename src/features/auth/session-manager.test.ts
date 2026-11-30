import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ADMIN_ID, OTHER_ADMIN_ID, adminSession, base, problem } from '@/test/auth-handlers';
import { mockServer } from '@/test/server';
import { apiRequest } from '@/shared/http/client';
import { configureAuthBridge } from '@/shared/http/auth-bridge';
import { SessionManager } from './session-manager';

function createManager() {
  const onCleared = vi.fn();
  const manager = new SessionManager({ onCleared, channel: null });
  configureAuthBridge(manager.bridge);
  return { manager, onCleared };
}

describe('SessionManager (servidor simulado)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('restaura la sesión con la cookie de refresh y conserva el token solo en memoria', async () => {
    let headers: Headers | null = null;
    mockServer.use(
      http.post(`${base}/admin/auth/refresh`, ({ request }) => {
        headers = request.headers;
        return HttpResponse.json(adminSession({ token: 'a'.repeat(40) }));
      }),
    );
    const { manager } = createManager();

    await manager.ensureSession();

    expect(manager.getSnapshot().status).toBe('authenticated');
    expect(manager.getSnapshot().identity?.id).toBe(ADMIN_ID);
    expect(manager.getAccessToken()).toBe('a'.repeat(40));
    expect(headers!.get('x-csrf-guard')).toBe('1');
    expect(headers!.get('idempotency-key')).toMatch(/^[0-9a-f-]{36}$/);
    expect(JSON.stringify(manager.getSnapshot())).not.toContain('a'.repeat(40));
    expect(JSON.stringify({ ...localStorage })).not.toContain('a'.repeat(40));
    expect(JSON.stringify({ ...sessionStorage })).not.toContain('a'.repeat(40));
  });

  it('queda anónima cuando no hay cookie válida', async () => {
    mockServer.use(
      http.post(`${base}/admin/auth/refresh`, () => problem(401, 'AUTHENTICATION_REQUIRED')),
    );
    const { manager } = createManager();

    await manager.ensureSession();

    expect(manager.getSnapshot().status).toBe('anonymous');
    expect(manager.getSnapshot().notice).toBeNull();
  });

  it('informa error de conexión sin forzar un cierre de sesión', async () => {
    mockServer.use(http.post(`${base}/admin/auth/refresh`, () => HttpResponse.error()));
    const { manager } = createManager();

    await manager.ensureSession();

    expect(manager.getSnapshot().status).toBe('error');
    expect(manager.getSnapshot().error?.kind).toBe('network');
  });

  it('muestra el rechazo de origen o CSRF como error y no como sesión anónima', async () => {
    mockServer.use(http.post(`${base}/admin/auth/refresh`, () => problem(403, 'CSRF_REJECTED')));
    const { manager } = createManager();

    await manager.ensureSession();

    expect(manager.getSnapshot().status).toBe('error');
    expect(manager.getSnapshot().error?.kind).toBe('forbidden');
  });

  it('serializa renovaciones concurrentes en una sola petición', async () => {
    let calls = 0;
    mockServer.use(
      http.post(`${base}/admin/auth/refresh`, async () => {
        calls += 1;
        await new Promise((resolve) => setTimeout(resolve, 20));
        return HttpResponse.json(adminSession());
      }),
    );
    const { manager } = createManager();

    const results = await Promise.all([
      manager.refreshAccess(),
      manager.refreshAccess(),
      manager.refreshAccess(),
      manager.ensureSession().then(() => manager.getAccessToken()),
    ]);

    expect(calls).toBe(1);
    expect(new Set(results).size).toBe(1);
  });

  it('reutiliza la misma Idempotency-Key tras perder la respuesta de un refresh', async () => {
    const keys: Array<string | null> = [];
    mockServer.use(
      http.post(`${base}/admin/auth/refresh`, ({ request }) => {
        keys.push(request.headers.get('idempotency-key'));
        if (keys.length === 1) return HttpResponse.error();
        return HttpResponse.json(adminSession());
      }),
    );
    const { manager } = createManager();

    await expect(manager.refreshAccess()).rejects.toMatchObject({ name: 'NetworkError' });
    await manager.refreshAccess();

    expect(keys).toHaveLength(2);
    expect(keys[0]).toBe(keys[1]);

    await vi.advanceTimersByTimeAsync(0);
    mockServer.use(
      http.post(`${base}/admin/auth/refresh`, ({ request }) => {
        keys.push(request.headers.get('idempotency-key'));
        return HttpResponse.json(adminSession());
      }),
    );
    await manager.refreshAccess();
    expect(keys[2]).not.toBe(keys[1]);
  });

  it('renueva el acceso antes de que venza el token', async () => {
    let calls = 0;
    mockServer.use(
      http.post(`${base}/admin/auth/refresh`, () => {
        calls += 1;
        return HttpResponse.json(adminSession({ accessExpiresIn: 900 }));
      }),
    );
    const { manager } = createManager();
    await manager.ensureSession();
    expect(calls).toBe(1);

    await vi.advanceTimersByTimeAsync(839_000);
    expect(calls).toBe(1);

    await vi.advanceTimersByTimeAsync(2_000);
    expect(calls).toBe(2);
  });

  it('al vencer la sesión limpia datos, token y programa el aviso', async () => {
    mockServer.use(
      http.post(`${base}/admin/auth/refresh`, () => HttpResponse.json(adminSession())),
      http.get(`${base}/admin/me`, () => problem(401, 'SESSION_EXPIRED')),
    );
    const { manager, onCleared } = createManager();
    await manager.ensureSession();
    mockServer.use(http.post(`${base}/admin/auth/refresh`, () => problem(401, 'SESSION_EXPIRED')));
    onCleared.mockClear();

    await expect(apiRequest({ path: '/admin/me' })).rejects.toMatchObject({ status: 401 });

    const snapshot = manager.getSnapshot();
    expect(snapshot.status).toBe('anonymous');
    expect(snapshot.notice).toBe('expired');
    expect(snapshot.identity).toBeNull();
    expect(manager.getAccessToken()).toBeNull();
    expect(onCleared).toHaveBeenCalled();
  });

  it('limpia la caché cuando otra pestaña inicia sesión con otro administrador', async () => {
    const { manager, onCleared } = createManager();
    manager.applySession(adminSession({ id: ADMIN_ID }));
    onCleared.mockClear();

    manager.applySession(adminSession({ id: ADMIN_ID, token: 'b'.repeat(40) }));
    expect(onCleared).not.toHaveBeenCalled();

    manager.applySession(adminSession({ id: OTHER_ADMIN_ID }));
    expect(onCleared).toHaveBeenCalledTimes(1);
  });

  it('cierra sesión: llama al servidor con CSRF, limpia todo y confirma', async () => {
    let seen: Headers | null = null;
    mockServer.use(
      http.post(`${base}/admin/auth/logout`, ({ request }) => {
        seen = request.headers;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { manager, onCleared } = createManager();
    manager.applySession(adminSession());

    const confirmed = await manager.logout();

    expect(confirmed).toBe(true);
    expect(seen!.get('x-csrf-guard')).toBe('1');
    expect(seen!.get('idempotency-key')).toBeTruthy();
    expect(manager.getSnapshot()).toMatchObject({
      status: 'anonymous',
      identity: null,
      notice: 'logout',
    });
    expect(manager.getAccessToken()).toBeNull();
    expect(onCleared).toHaveBeenCalled();
  });

  it('si el servidor no confirma el cierre, limpia el navegador y lo advierte', async () => {
    mockServer.use(http.post(`${base}/admin/auth/logout`, () => HttpResponse.error()));
    const { manager } = createManager();
    manager.applySession(adminSession());

    const confirmed = await manager.logout();

    expect(confirmed).toBe(false);
    expect(manager.getSnapshot().notice).toBe('logout-unconfirmed');
    expect(manager.getAccessToken()).toBeNull();
  });

  it('el cierre de sesión en otra pestaña limpia esta pestaña', () => {
    let listener: ((event: MessageEvent) => void) | null = null;
    const channel = {
      postMessage: vi.fn(),
      addEventListener: (_: 'message', handler: (event: MessageEvent) => void) => {
        listener = handler;
      },
      close: vi.fn(),
    };
    const manager = new SessionManager({ onCleared: vi.fn(), channel });
    manager.applySession(adminSession());

    listener!(new MessageEvent('message', { data: 'logout' }));

    expect(manager.getSnapshot().status).toBe('anonymous');
    expect(manager.getSnapshot().notice).toBe('logout');
  });
});

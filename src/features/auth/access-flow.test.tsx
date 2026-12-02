import { screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import {
  CHALLENGE_ID,
  adminSession,
  anonymousRefresh,
  authenticatedRefresh,
  base,
  challenge,
  problem,
} from '@/test/auth-handlers';
import { renderApp } from '@/test/render-app';
import { mockServer } from '@/test/server';

const PASSWORD = 'clave-de-prueba-123';

async function fillLogin(user: ReturnType<typeof userEvent.setup>) {
  await user.type(await screen.findByLabelText('Correo electrónico'), 'admin@example.test');
  await user.type(screen.getByLabelText('Contraseña'), PASSWORD);
  await user.click(screen.getByRole('button', { name: 'Continuar' }));
}

describe('V01 inicio de sesión (servidor simulado)', () => {
  it('valida la forma antes de llamar al servidor y asocia los errores a sus campos', async () => {
    mockServer.use(anonymousRefresh);
    const user = userEvent.setup();
    renderApp(['/ingresar']);

    await user.click(await screen.findByRole('button', { name: 'Continuar' }));

    const email = screen.getByLabelText('Correo electrónico');
    expect(email).toBeInvalid();
    expect(email).toHaveAccessibleDescription('Escribe tu correo.');
    expect(screen.getByLabelText('Contraseña')).toBeInvalid();
  });

  it('muestra un error genérico ante credenciales inválidas, sin revelar la causa', async () => {
    mockServer.use(
      anonymousRefresh,
      http.post(`${base}/admin/auth/challenges`, () =>
        problem(401, 'INVALID_CREDENTIALS', { detail: 'La cuenta admin@example.test no existe' }),
      ),
    );
    const user = userEvent.setup();
    renderApp(['/ingresar']);

    await fillLogin(user);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('El correo o la contraseña no son correctos');
    expect(alert).not.toHaveTextContent('no existe');
  });

  it('muestra la espera indicada por el servidor ante 429', async () => {
    mockServer.use(
      anonymousRefresh,
      http.post(`${base}/admin/auth/challenges`, () =>
        problem(429, 'TOO_MANY_REQUESTS', { retryAfter: 42 }),
      ),
    );
    const user = userEvent.setup();
    renderApp(['/ingresar']);

    await fillLogin(user);

    expect(await screen.findByRole('alert')).toHaveTextContent('42 segundos');
  });

  it('envía el desafío con Idempotency-Key, avanza a V02 y no deja datos en la URL', async () => {
    let received: { headers: Headers; body: unknown } | null = null;
    mockServer.use(
      anonymousRefresh,
      http.post(`${base}/admin/auth/challenges`, async ({ request }) => {
        received = { headers: request.headers, body: await request.json() };
        return HttpResponse.json(challenge(), { status: 202 });
      }),
    );
    const user = userEvent.setup();
    const { router } = renderApp(['/ingresar']);

    await fillLogin(user);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Código de verificación' }),
    ).toBeVisible();
    expect(received!.headers.get('idempotency-key')).toMatch(/^[0-9a-f-]{36}$/);
    expect(received!.body).toEqual({ correo: 'admin@example.test', contrasena: PASSWORD });
    expect(router.state.location.pathname).toBe('/verificar-codigo');
    expect(router.state.location.search).toBe('');
    expect(router.state.location.hash).toBe('');
    expect(JSON.stringify(router.state.location.state ?? null)).not.toContain(CHALLENGE_ID);
  });

  it('conserva la clave al reintentar tras perder la conexión y la cambia si se edita el formulario', async () => {
    const keys: Array<string | null> = [];
    mockServer.use(
      anonymousRefresh,
      http.post(`${base}/admin/auth/challenges`, ({ request }) => {
        keys.push(request.headers.get('idempotency-key'));
        return HttpResponse.error();
      }),
    );
    const user = userEvent.setup();
    renderApp(['/ingresar']);

    await fillLogin(user);
    await screen.findByRole('alert');
    await user.click(screen.getByRole('button', { name: 'Continuar' }));
    await waitFor(() => expect(keys).toHaveLength(2));
    expect(keys[0]).toBe(keys[1]);

    await user.type(screen.getByLabelText('Contraseña'), 'x');
    await user.click(screen.getByRole('button', { name: 'Continuar' }));
    await waitFor(() => expect(keys).toHaveLength(3));
    expect(keys[2]).not.toBe(keys[1]);
  });

  it('redirige a la aplicación cuando ya existe una sesión válida', async () => {
    mockServer.use(authenticatedRefresh());
    renderApp(['/ingresar']);

    expect(await screen.findByRole('heading', { level: 1, name: 'Inicio' })).toBeVisible();
  });
});

describe('V02 código administrativo (servidor simulado)', () => {
  async function reachCodePage(
    user: ReturnType<typeof userEvent.setup>,
    challengeBody = challenge(),
  ) {
    mockServer.use(
      anonymousRefresh,
      http.post(`${base}/admin/auth/challenges`, () =>
        HttpResponse.json(challengeBody, {
          status: 202,
          headers: { Date: new Date().toUTCString() },
        }),
      ),
    );
    const app = renderApp(['/ingresar']);
    await fillLogin(user);
    await screen.findByRole('heading', { level: 1, name: 'Código de verificación' });
    return app;
  }

  it('sin desafío en memoria vuelve a V01', async () => {
    mockServer.use(anonymousRefresh);
    renderApp(['/verificar-codigo']);

    expect(await screen.findByRole('heading', { level: 1, name: 'Iniciar sesión' })).toBeVisible();
  });

  it('rechaza códigos que no tienen seis dígitos sin llamar al servidor', async () => {
    const user = userEvent.setup();
    await reachCodePage(user);

    await user.type(screen.getByLabelText('Código'), '12ab');
    await user.click(screen.getByRole('button', { name: 'Verificar código' }));

    expect(await screen.findByText('El código tiene seis dígitos.')).toBeVisible();
  });

  it('muestra el error del servidor, vacía el campo y devuelve el foco', async () => {
    const user = userEvent.setup();
    await reachCodePage(user);
    mockServer.use(
      http.post(`${base}/admin/auth/challenges/${CHALLENGE_ID}/verify`, () =>
        problem(401, 'CODE_INVALID', { detail: 'El código no es correcto.' }),
      ),
    );

    await user.type(screen.getByLabelText('Código'), '123456');
    await user.click(screen.getByRole('button', { name: 'Verificar código' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('El código no es correcto.');
    const input = screen.getByLabelText('Código');
    expect(input).toHaveValue('');
    expect(input).toHaveFocus();
  });

  it('crea la sesión solo al verificar, con cookies incluidas y sin código en la URL', async () => {
    const user = userEvent.setup();
    const { router, services } = await reachCodePage(user);
    let body: unknown = null;
    mockServer.use(
      http.post(`${base}/admin/auth/challenges/${CHALLENGE_ID}/verify`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(adminSession({ nombre: 'Ada Admin' }));
      }),
    );
    expect(services.manager.getSnapshot().status).toBe('anonymous');

    await user.type(screen.getByLabelText('Código'), '123456');
    await user.click(screen.getByRole('button', { name: 'Verificar código' }));

    expect(await screen.findByText('Sesión de Ada Admin')).toBeVisible();
    expect(body).toEqual({ codigo: '123456' });
    expect(services.manager.getSnapshot().status).toBe('authenticated');
    expect(router.state.location.pathname).toBe('/inicio');
    expect(router.state.location.search).toBe('');
    expect(services.challenges.getSnapshot()).toBeNull();
  });

  it('acepta pegar el código con espacios o guiones y lo envía normalizado (3.3.8)', async () => {
    const user = userEvent.setup();
    await reachCodePage(user);
    let body: unknown = null;
    mockServer.use(
      http.post(`${base}/admin/auth/challenges/${CHALLENGE_ID}/verify`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(adminSession({ nombre: 'Ada Admin' }));
      }),
    );

    const input = screen.getByLabelText('Código');
    expect(input).toHaveAttribute('autocomplete', 'one-time-code');
    await user.click(input);
    await user.paste('123 456');
    await user.click(screen.getByRole('button', { name: 'Verificar código' }));

    expect(await screen.findByText('Sesión de Ada Admin')).toBeVisible();
    expect(body).toEqual({ codigo: '123456' });
  });

  it('permite pegar la contraseña y la identifica para el gestor de contraseñas (3.3.8)', async () => {
    mockServer.use(anonymousRefresh);
    const user = userEvent.setup();
    renderApp(['/ingresar']);
    const password = await screen.findByLabelText('Contraseña');
    expect(password).toHaveAttribute('autocomplete', 'current-password');
    expect(screen.getByLabelText('Correo electrónico')).toHaveAttribute('autocomplete', 'username');
    await user.click(password);
    await user.paste('contrasena-larga-pegada');
    expect(password).toHaveValue('contrasena-larga-pegada');
  });

  it('mantiene deshabilitado el reenvío hasta la hora que fija el servidor', async () => {
    const user = userEvent.setup();
    await reachCodePage(user);

    expect(screen.getByRole('button', { name: 'Reenviar código' })).toBeDisabled();
    expect(screen.getByText(/Podrás solicitar otro código en/)).toBeVisible();
  });

  it('reenvía el código cuando el servidor lo permite y actualiza los tiempos', async () => {
    const user = userEvent.setup();
    await reachCodePage(user, challenge({ reenvioEn: new Date(Date.now() - 1000).toISOString() }));
    const next = challenge({ reenvioEn: new Date(Date.now() + 60_000).toISOString() });
    let calls = 0;
    mockServer.use(
      http.post(`${base}/admin/auth/challenges/${CHALLENGE_ID}/resend`, () => {
        calls += 1;
        return HttpResponse.json(next, { status: 202 });
      }),
    );

    await user.click(await screen.findByRole('button', { name: 'Reenviar código' }));

    await waitFor(() => expect(calls).toBe(1));
    expect(await screen.findByText(/Podrás solicitar otro código en/)).toBeVisible();
  });

  it('el reloj del servidor decide la espera aunque el reloj local esté adelantado', async () => {
    const user = userEvent.setup();
    const serverNow = new Date(Date.now() - 3_600_000);
    mockServer.use(
      anonymousRefresh,
      http.post(`${base}/admin/auth/challenges`, () =>
        HttpResponse.json(
          challenge({
            reenvioEn: new Date(serverNow.getTime() + 60_000).toISOString(),
            expiraEn: new Date(serverNow.getTime() + 600_000).toISOString(),
          }),
          { status: 202, headers: { Date: serverNow.toUTCString() } },
        ),
      ),
    );
    renderApp(['/ingresar']);
    await fillLogin(user);
    await screen.findByRole('heading', { level: 1, name: 'Código de verificación' });

    expect(screen.getByRole('button', { name: 'Reenviar código' })).toBeDisabled();
    expect(screen.getByText(/Vence en (9:5\d|10:0[01])/)).toBeVisible();
  });
});

describe('guards y cierre de sesión (servidor simulado)', () => {
  it('redirige a V01 desde una ruta protegida sin sesión', async () => {
    mockServer.use(anonymousRefresh);
    const { router } = renderApp(['/403']);

    expect(await screen.findByRole('heading', { level: 1, name: 'Iniciar sesión' })).toBeVisible();
    expect(router.state.location.pathname).toBe('/ingresar');
  });

  it('tras iniciar sesión vuelve a la ruta protegida solicitada', async () => {
    mockServer.use(
      anonymousRefresh,
      http.post(`${base}/admin/auth/challenges`, () =>
        HttpResponse.json(challenge(), { status: 202 }),
      ),
      http.post(`${base}/admin/auth/challenges/${CHALLENGE_ID}/verify`, () =>
        HttpResponse.json(adminSession()),
      ),
    );
    const user = userEvent.setup();
    const { router } = renderApp(['/403']);

    await fillLogin(user);
    await user.type(await screen.findByLabelText('Código'), '123456');
    await user.click(screen.getByRole('button', { name: 'Verificar código' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Acceso denegado' })).toBeVisible();
    expect(router.state.location.pathname).toBe('/403');
  });

  it('muestra el aviso de sesión vencida y no deja datos protegidos', async () => {
    mockServer.use(authenticatedRefresh());
    const { services } = renderApp(['/']);
    await screen.findByText(/Sesión de /);
    mockServer.use(
      http.get(`${base}/admin/me`, () => problem(401, 'SESSION_EXPIRED')),
      http.post(`${base}/admin/auth/refresh`, () => problem(401, 'SESSION_EXPIRED')),
    );

    await services.manager.revalidate();

    expect(await screen.findByText('Tu sesión venció')).toBeVisible();
    expect(screen.queryByText(/Sesión de /)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cerrar sesión' })).not.toBeInTheDocument();
  });

  it('cierra sesión, vuelve a V01 y al recargar la ruta protegida exige acceso', async () => {
    mockServer.use(
      authenticatedRefresh(),
      http.post(`${base}/admin/auth/logout`, () => new HttpResponse(null, { status: 204 })),
    );
    const user = userEvent.setup();
    const { router, services } = renderApp(['/']);
    await screen.findByText(/Sesión de /);

    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
    const dialog = await screen.findByRole('dialog', { name: '¿Cerrar sesión?' });
    await user.click(within(dialog).getByRole('button', { name: 'Cerrar sesión' }));

    expect(await screen.findByText('Sesión cerrada')).toBeVisible();
    expect(router.state.location.pathname).toBe('/ingresar');
    expect(router.state.location.state).toBeNull();
    expect(services.manager.getAccessToken()).toBeNull();

    mockServer.use(anonymousRefresh);
    await router.navigate('/');
    await waitFor(() => expect(router.state.location.pathname).toBe('/ingresar'));
    expect(router.state.location.state).toBeNull();
    expect(await screen.findByRole('heading', { level: 1, name: 'Iniciar sesión' })).toBeVisible();
    expect(screen.queryByText(/Sesión de /)).not.toBeInTheDocument();
  });

  it('el estado de error de conexión no cierra la sesión y permite reintentar', async () => {
    let calls = 0;
    mockServer.use(
      http.post(`${base}/admin/auth/refresh`, () => {
        calls += 1;
        return calls === 1 ? HttpResponse.error() : HttpResponse.json(adminSession());
      }),
    );
    const user = userEvent.setup();
    renderApp(['/']);

    expect(await screen.findByRole('alert')).toHaveTextContent('Sin conexión con el servidor');
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByText(/Sesión de /)).toBeVisible();
  });
});

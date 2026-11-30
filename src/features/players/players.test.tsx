import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { authenticatedRefresh, base, problem } from '@/test/auth-handlers';
import { adminPlayerFixture, playerFixture, uuid } from '@/test/fixtures';
import { renderApp } from '@/test/render-app';
import { mockServer } from '@/test/server';

const playerA = playerFixture({ id: uuid(1), nombreVisible: 'Ana' });
const playerB = playerFixture({ id: uuid(2), nombreVisible: 'Beto', estado: 'SUSPENDIDA' });

describe('V14 listado de jugadores (servidor simulado)', () => {
  it('lista datos mínimos con estado y enlace al expediente', async () => {
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/players`, () =>
        HttpResponse.json({ items: [playerA, playerB], nextCursor: null }),
      ),
    );
    renderApp(['/jugadores']);

    const table = await screen.findByRole('table', { name: 'Jugadores' });
    expect(within(table).getByRole('link', { name: 'Ana' })).toHaveAttribute(
      'href',
      `/jugadores/${uuid(1)}`,
    );
    expect(within(table).getByText('Suspendida')).toBeVisible();
    expect(within(table).queryByText(/@/)).toBeNull();
  });

  it('busca y filtra en el servidor con q y estado', async () => {
    const seen: { q: string | null; estado: string | null }[] = [];
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/players`, ({ request }) => {
        const params = new URL(request.url).searchParams;
        seen.push({ q: params.get('q'), estado: params.get('estado') });
        return HttpResponse.json({
          items: params.get('q') ? [playerB] : [playerA, playerB],
          nextCursor: null,
        });
      }),
    );
    const user = userEvent.setup();
    renderApp(['/jugadores']);

    await screen.findByRole('table', { name: 'Jugadores' });
    await user.type(screen.getByLabelText('Buscar jugador'), 'Beto');
    await user.selectOptions(screen.getByLabelText('Estado de la cuenta'), 'SUSPENDIDA');
    await user.click(screen.getByRole('button', { name: 'Buscar' }));

    await waitFor(() => expect(seen).toContainEqual({ q: 'Beto', estado: 'SUSPENDIDA' }));
    expect(await screen.findByRole('link', { name: 'Beto' })).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Ana' })).toBeNull();
  });

  it('muestra vacío y carga más con el cursor', async () => {
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/players`, ({ request }) => {
        const cursor = new URL(request.url).searchParams.get('cursor');
        return cursor
          ? HttpResponse.json({ items: [playerB], nextCursor: null })
          : HttpResponse.json({ items: [playerA], nextCursor: 'c2' });
      }),
    );
    const user = userEvent.setup();
    renderApp(['/jugadores']);

    await user.click(await screen.findByRole('button', { name: 'Cargar más' }));
    expect(await screen.findByRole('link', { name: 'Beto' })).toBeVisible();
  });

  it('informa cuando no hay jugadores', async () => {
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/players`, () => HttpResponse.json({ items: [], nextCursor: null })),
    );
    renderApp(['/jugadores']);

    expect(await screen.findByText('Aún no hay jugadores')).toBeVisible();
  });
});

describe('V15 expediente del jugador (servidor simulado)', () => {
  const id = uuid(1);

  function detail() {
    return http.get(`${base}/admin/players/${id}`, () =>
      HttpResponse.json(adminPlayerFixture({ id, nombreVisible: 'Ana' })),
    );
  }

  it('muestra estado, economía y progreso', async () => {
    mockServer.use(authenticatedRefresh(), detail());
    renderApp([`/jugadores/${id}`]);

    expect(await screen.findByRole('heading', { level: 1, name: 'Ana' })).toBeVisible();
    expect(screen.getByText('420')).toBeVisible();
    expect(screen.getByText('1300')).toBeVisible();
    expect(screen.getByText(/4 de 5 \(3 disponibles, 1 reservadas\)/)).toBeVisible();
    expect(screen.getByText('Sin regeneración pendiente')).toBeVisible();
  });

  it('lista los movimientos de gemas con cursor', async () => {
    mockServer.use(
      authenticatedRefresh(),
      detail(),
      http.get(`${base}/admin/players/${id}/gem-movements`, () =>
        HttpResponse.json({
          items: [
            {
              id: uuid(30),
              tipo: 'AJUSTE_ADMIN',
              cantidad: -50,
              saldoPosterior: 370,
              creadoEn: '2026-11-29T10:00:00Z',
              referenciaId: null,
              descripcion: 'Corrección verificada',
            },
          ],
          nextCursor: null,
        }),
      ),
    );
    const user = userEvent.setup();
    renderApp([`/jugadores/${id}`]);

    await user.click(await screen.findByRole('tab', { name: 'Movimientos' }));
    const table = await screen.findByRole('table', { name: 'Movimientos de gemas' });
    expect(within(table).getByText('Ajuste administrativo')).toBeVisible();
    expect(within(table).getByText('370')).toBeVisible();
  });

  it('no muestra datos personales hasta enviar un motivo y permite ocultarlos', async () => {
    let seen: { headers: Headers; body: unknown } | null = null;
    mockServer.use(
      authenticatedRefresh(),
      detail(),
      http.post(`${base}/admin/players/${id}/personal-data-accesses`, async ({ request }) => {
        seen = { headers: request.headers, body: await request.json() };
        return HttpResponse.json({
          id,
          nombre: 'Ana',
          apellidos: 'García',
          fechaNacimiento: '2001-04-05',
          correo: 'ana@example.test',
          avatarMediaId: null,
          estado: 'ACTIVA',
          suspensionHasta: null,
          creadaEn: '2026-10-01T15:00:00Z',
          version: 2,
        });
      }),
    );
    const user = userEvent.setup();
    renderApp([`/jugadores/${id}`]);

    await user.click(await screen.findByRole('tab', { name: 'Datos personales' }));
    expect(screen.queryByText('ana@example.test')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Consultar datos personales' }));
    const dialog = await screen.findByRole('dialog', { name: 'Consultar datos personales' });
    await user.click(within(dialog).getByRole('button', { name: 'Consultar' }));
    expect(within(dialog).getByText('Escribe entre 10 y 500 caracteres.')).toBeVisible();
    await user.type(within(dialog).getByLabelText('Motivo'), 'Solicitud de soporte número 12');
    await user.click(within(dialog).getByRole('button', { name: 'Consultar' }));

    expect(await screen.findByText('ana@example.test')).toBeVisible();
    expect(seen!.headers.get('idempotency-key')).toBeTruthy();
    expect(seen!.body).toEqual({
      motivo: 'Solicitud de soporte número 12',
      solicitudPrivacidadId: null,
    });

    await user.click(screen.getByRole('button', { name: 'Ocultar datos personales' }));
    expect(screen.queryByText('ana@example.test')).toBeNull();
  });

  it('descarta los datos personales al cambiar de pestaña', async () => {
    mockServer.use(
      authenticatedRefresh(),
      detail(),
      http.post(`${base}/admin/players/${id}/personal-data-accesses`, () =>
        HttpResponse.json({
          id,
          nombre: 'Ana',
          apellidos: 'García',
          fechaNacimiento: '2001-04-05',
          correo: 'ana@example.test',
          avatarMediaId: null,
          estado: 'ACTIVA',
          suspensionHasta: null,
          creadaEn: '2026-10-01T15:00:00Z',
          version: 2,
        }),
      ),
    );
    const user = userEvent.setup();
    renderApp([`/jugadores/${id}`]);

    await user.click(await screen.findByRole('tab', { name: 'Datos personales' }));
    await user.click(screen.getByRole('button', { name: 'Consultar datos personales' }));
    const dialog = await screen.findByRole('dialog', { name: 'Consultar datos personales' });
    await user.type(within(dialog).getByLabelText('Motivo'), 'Solicitud de soporte número 12');
    await user.click(within(dialog).getByRole('button', { name: 'Consultar' }));
    await screen.findByText('ana@example.test');

    await user.click(screen.getByRole('tab', { name: 'Resumen' }));
    await user.click(screen.getByRole('tab', { name: 'Datos personales' }));
    expect(screen.queryByText('ana@example.test')).toBeNull();
  });

  it('aplica un ajuste de gemas con confirmación, motivo y reautenticación', async () => {
    const keys: (string | null)[] = [];
    let confirmed = false;
    let body: unknown = null;
    mockServer.use(
      authenticatedRefresh(),
      detail(),
      http.post(`${base}/admin/players/${id}/gem-adjustments`, async ({ request }) => {
        keys.push(request.headers.get('idempotency-key'));
        if (!confirmed) return problem(403, 'REAUTHENTICATION_REQUIRED');
        body = await request.json();
        return HttpResponse.json(
          {
            id: uuid(40),
            jugadorId: id,
            campo: 'GEMAS',
            cantidad: -50,
            creadoEn: '2026-11-30T20:00:00Z',
            economia: adminPlayerFixture().economia,
          },
          { status: 201 },
        );
      }),
      http.post(`${base}/auth/reauthentications`, () => {
        confirmed = true;
        return HttpResponse.json({
          confirmadaEn: '2026-11-30T20:00:00Z',
          validaHasta: '2026-11-30T20:05:00Z',
        });
      }),
    );
    const user = userEvent.setup();
    renderApp([`/jugadores/${id}`]);

    await user.click(await screen.findByRole('tab', { name: 'Ajustes' }));
    await user.type(screen.getByLabelText('Cantidad de gemas'), '-50');
    await user.click(screen.getByRole('button', { name: 'Revisar ajuste de gemas' }));
    const dialog = await screen.findByRole('dialog', { name: 'Confirmar ajuste de gemas' });
    await user.type(within(dialog).getByLabelText('Motivo'), 'Compra duplicada comprobada');
    await user.click(within(dialog).getByRole('button', { name: 'Aplicar ajuste' }));

    const reauth = await screen.findByRole('dialog', { name: 'Confirma tu identidad' });
    await user.type(within(reauth).getByLabelText('Contraseña'), 'clave-de-prueba-123');
    await user.click(within(reauth).getByRole('button', { name: 'Confirmar' }));

    await waitFor(() => expect(body).not.toBeNull());
    expect(keys).toHaveLength(2);
    expect(keys[0]).toBe(keys[1]);
    expect(body).toEqual({
      cantidad: -50,
      motivo: 'Compra duplicada comprobada',
      casoRevisionId: null,
    });
    expect(await screen.findByText('Ajuste de gemas aplicado.')).toBeVisible();
  });

  it('valida cantidad no nula y rango de vidas antes de confirmar', async () => {
    mockServer.use(authenticatedRefresh(), detail());
    const user = userEvent.setup();
    renderApp([`/jugadores/${id}`]);

    await user.click(await screen.findByRole('tab', { name: 'Ajustes' }));
    await user.type(screen.getByLabelText('Cantidad de vidas'), '9');
    await user.click(screen.getByRole('button', { name: 'Revisar ajuste de vidas' }));

    expect(await screen.findByText('Máximo 5.')).toBeVisible();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('muestra el conflicto de estado del servidor en el ajuste de XP', async () => {
    mockServer.use(
      authenticatedRefresh(),
      detail(),
      http.post(`${base}/admin/players/${id}/xp-adjustments`, () =>
        problem(409, 'STATE_CONFLICT', { detail: 'La XP acumulada quedaría negativa.' }),
      ),
    );
    const user = userEvent.setup();
    renderApp([`/jugadores/${id}`]);

    await user.click(await screen.findByRole('tab', { name: 'Ajustes' }));
    await user.type(screen.getByLabelText('Cantidad de XP'), '-99999');
    await user.click(screen.getByRole('button', { name: 'Revisar ajuste de XP' }));
    const dialog = await screen.findByRole('dialog', { name: 'Confirmar ajuste de XP' });
    await user.type(within(dialog).getByLabelText('Motivo'), 'Corrección por duplicado');
    await user.click(within(dialog).getByRole('button', { name: 'Aplicar ajuste' }));

    expect(await within(dialog).findByText('La XP acumulada quedaría negativa.')).toBeVisible();
  });

  it('corrige progreso desde un intento aprobado', async () => {
    let body: unknown = null;
    mockServer.use(
      authenticatedRefresh(),
      detail(),
      http.post(`${base}/admin/players/${id}/progress-corrections`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(
          {
            id: uuid(41),
            jugadorId: id,
            progreso: adminPlayerFixture().progreso,
            economia: adminPlayerFixture().economia,
            creadaEn: '2026-11-30T20:00:00Z',
          },
          { status: 201 },
        );
      }),
    );
    const user = userEvent.setup();
    renderApp([`/jugadores/${id}`]);

    await user.click(await screen.findByRole('tab', { name: 'Ajustes' }));
    await user.type(screen.getByLabelText('Intento aprobado'), uuid(77));
    await user.click(screen.getByRole('button', { name: 'Revisar corrección de progreso' }));
    const dialog = await screen.findByRole('dialog', { name: 'Confirmar corrección de progreso' });
    await user.type(within(dialog).getByLabelText('Motivo'), 'Falló la restauración del nivel');
    await user.click(within(dialog).getByRole('button', { name: 'Aplicar corrección' }));

    await waitFor(() => expect(body).not.toBeNull());
    expect(body).toEqual({
      intentoAprobadoId: uuid(77),
      motivo: 'Falló la restauración del nivel',
    });
  });

  it('informa que el jugador no existe', async () => {
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/players/${uuid(404)}`, () => problem(404, 'NOT_FOUND')),
    );
    renderApp([`/jugadores/${uuid(404)}`]);

    expect(await screen.findByText('Recurso no encontrado')).toBeVisible();
  });
});

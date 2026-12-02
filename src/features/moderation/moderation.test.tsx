import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { authenticatedRefresh, base, problem } from '@/test/auth-handlers';
import { adminPlayerFixture, reviewCaseFixture, sanctionFixture, uuid } from '@/test/fixtures';
import { renderApp } from '@/test/render-app';
import { mockServer } from '@/test/server';

const playerId = uuid(1);
const active = sanctionFixture({ id: uuid(11), jugadorId: playerId });
const expired = sanctionFixture({
  id: uuid(12),
  jugadorId: playerId,
  tipo: 'BLOQUEO',
  venceEn: null,
  vigente: false,
  levantadaEn: '2026-11-25T10:00:00Z',
});

function sanctionHandlers(items = [active, expired]) {
  return [
    http.get(`${base}/admin/players/${playerId}`, () =>
      HttpResponse.json(adminPlayerFixture({ id: playerId, nombreVisible: 'Ana' })),
    ),
    http.get(`${base}/admin/players/${playerId}/sanctions`, () =>
      HttpResponse.json({ items, nextCursor: null }),
    ),
  ];
}

describe('V16 sanciones de un jugador (servidor simulado)', () => {
  it('lista estado y fechas sin mostrar motivos privados', async () => {
    mockServer.use(authenticatedRefresh(), ...sanctionHandlers());
    renderApp([`/jugadores/${playerId}/sanciones`]);

    const table = await screen.findByRole('table', { name: 'Sanciones' });
    expect(within(table).getByText('Vigente')).toBeVisible();
    expect(within(table).getByText('Levantada')).toBeVisible();
    expect(within(table).getByText('No vence')).toBeVisible();
    expect(screen.queryByText('Motivo privado de la sanción')).toBeNull();
    expect(screen.getByText('Sanción vigente')).toBeVisible();
  });

  it('abre el detalle en un panel lateral con el motivo', async () => {
    mockServer.use(
      authenticatedRefresh(),
      ...sanctionHandlers(),
      http.get(`${base}/admin/sanctions/${active.id}`, () => HttpResponse.json(active)),
    );
    const user = userEvent.setup();
    renderApp([`/jugadores/${playerId}/sanciones`]);

    const rows = await screen.findAllByRole('button', { name: /^Ver detalle/ });
    await user.click(rows[0]!);

    const drawer = await screen.findByRole('dialog', { name: 'Detalle de la sanción' });
    expect(await within(drawer).findByText('Motivo privado de la sanción')).toBeVisible();
    expect(within(drawer).getByText('Suspensión temporal')).toBeVisible();
  });

  it('levanta una sanción con motivo, If-Match y reautenticación', async () => {
    const keys: (string | null)[] = [];
    let confirmed = false;
    let seen: { ifMatch: string | null; body: unknown } | null = null;
    mockServer.use(
      authenticatedRefresh(),
      ...sanctionHandlers(),
      http.get(`${base}/admin/sanctions/${active.id}`, () => HttpResponse.json(active)),
      http.post(`${base}/admin/sanctions/${active.id}/revocations`, async ({ request }) => {
        keys.push(request.headers.get('idempotency-key'));
        if (!confirmed) return problem(403, 'REAUTHENTICATION_REQUIRED');
        seen = { ifMatch: request.headers.get('if-match'), body: await request.json() };
        return HttpResponse.json({
          ...active,
          vigente: false,
          levantadaEn: '2026-11-30T20:00:00Z',
        });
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
    renderApp([`/jugadores/${playerId}/sanciones`]);

    await user.click((await screen.findAllByRole('button', { name: /^Ver detalle/ }))[0]!);
    const drawer = await screen.findByRole('dialog', { name: 'Detalle de la sanción' });
    await user.click(await within(drawer).findByRole('button', { name: 'Levantar sanción' }));
    const dialog = await screen.findByRole('dialog', { name: 'Levantar sanción' });
    await user.type(within(dialog).getByLabelText('Motivo'), 'La apelación fue aceptada');
    await user.click(within(dialog).getByRole('button', { name: 'Levantar' }));

    const reauth = await screen.findByRole('dialog', { name: 'Confirma tu identidad' });
    await user.type(within(reauth).getByLabelText('Contraseña'), 'clave-de-prueba-123');
    await user.click(within(reauth).getByRole('button', { name: 'Confirmar' }));

    await waitFor(() => expect(seen).not.toBeNull());
    expect(keys[0]).toBe(keys[1]);
    expect(seen!.ifMatch).toBe('"v2"');
    expect(seen!.body).toEqual({ motivo: 'La apelación fue aceptada' });
  });

  it('aplica una suspensión de 3 días con motivo', async () => {
    let body: unknown = null;
    mockServer.use(
      authenticatedRefresh(),
      ...sanctionHandlers([]),
      http.post(`${base}/admin/players/${playerId}/sanctions`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(active, { status: 201 });
      }),
    );
    const user = userEvent.setup();
    renderApp([`/jugadores/${playerId}/sanciones`]);

    expect(await screen.findByText('Sin sanciones')).toBeVisible();
    await user.selectOptions(screen.getByLabelText('Tipo de sanción'), 'TEMPORAL-3');
    await user.click(screen.getByRole('button', { name: 'Aplicar sanción' }));
    const dialog = await screen.findByRole('dialog', { name: 'Aplicar sanción' });
    await user.type(within(dialog).getByLabelText('Motivo'), 'Uso de varias cuentas comprobado');
    await user.click(within(dialog).getByRole('button', { name: 'Aplicar' }));

    await waitFor(() => expect(body).not.toBeNull());
    expect(body).toEqual({
      tipo: 'TEMPORAL',
      duracionDias: 3,
      motivo: 'Uso de varias cuentas comprobado',
    });
  });

  it('aplica un bloqueo sin duración', async () => {
    let body: unknown = null;
    mockServer.use(
      authenticatedRefresh(),
      ...sanctionHandlers([]),
      http.post(`${base}/admin/players/${playerId}/sanctions`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(expired, { status: 201 });
      }),
    );
    const user = userEvent.setup();
    renderApp([`/jugadores/${playerId}/sanciones`]);

    await screen.findByText('Sin sanciones');
    await user.selectOptions(screen.getByLabelText('Tipo de sanción'), 'BLOQUEO');
    await user.click(screen.getByRole('button', { name: 'Aplicar sanción' }));
    const dialog = await screen.findByRole('dialog', { name: 'Aplicar sanción' });
    await user.type(within(dialog).getByLabelText('Motivo'), 'Fraude comprobado reiterado');
    await user.click(within(dialog).getByRole('button', { name: 'Aplicar' }));

    await waitFor(() => expect(body).not.toBeNull());
    expect(body).toEqual({ tipo: 'BLOQUEO', motivo: 'Fraude comprobado reiterado' });
  });

  it('muestra el rechazo del servidor al aplicar', async () => {
    mockServer.use(
      authenticatedRefresh(),
      ...sanctionHandlers([]),
      http.post(`${base}/admin/players/${playerId}/sanctions`, () =>
        problem(409, 'STATE_CONFLICT', { detail: 'La cuenta ya está bloqueada.' }),
      ),
    );
    const user = userEvent.setup();
    renderApp([`/jugadores/${playerId}/sanciones`]);

    await screen.findByText('Sin sanciones');
    await user.click(screen.getByRole('button', { name: 'Aplicar sanción' }));
    const dialog = await screen.findByRole('dialog', { name: 'Aplicar sanción' });
    await user.type(within(dialog).getByLabelText('Motivo'), 'Uso de varias cuentas comprobado');
    await user.click(within(dialog).getByRole('button', { name: 'Aplicar' }));

    expect(await within(dialog).findByText('La cuenta ya está bloqueada.')).toBeVisible();
  });
});

describe('V17 casos de revisión (servidor simulado)', () => {
  const pending = reviewCaseFixture({ id: uuid(21) });
  const resolved = reviewCaseFixture({
    id: uuid(22),
    tipo: 'RECOMPENSA_DUPLICADA',
    estado: 'RESUELTO',
    resueltoEn: '2026-11-30T10:00:00Z',
  });

  it('filtra por pendientes por defecto y permite ver resueltos', async () => {
    const seen: (string | null)[] = [];
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/review-cases`, ({ request }) => {
        const estado = new URL(request.url).searchParams.get('estado');
        seen.push(estado);
        return HttpResponse.json({
          items: estado === 'RESUELTO' ? [resolved] : [pending],
          nextCursor: null,
        });
      }),
    );
    const user = userEvent.setup();
    renderApp(['/revision']);

    expect(await screen.findByRole('link', { name: 'Saldo inconsistente' })).toHaveAttribute(
      'href',
      `/revision/${uuid(21)}`,
    );
    await user.selectOptions(screen.getByLabelText('Estado del caso'), 'RESUELTO');
    expect(await screen.findByRole('link', { name: 'Recompensa duplicada' })).toBeVisible();
    expect(seen).toContain('PENDIENTE');
    expect(seen).toContain('RESUELTO');
  });

  it('muestra vacío sin casos pendientes', async () => {
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/review-cases`, () =>
        HttpResponse.json({ items: [], nextCursor: null }),
      ),
    );
    renderApp(['/revision']);

    expect(await screen.findByText('Sin casos pendientes')).toBeVisible();
  });

  it('descarta un caso con motivo e If-Match', async () => {
    let seen: { ifMatch: string | null; body: unknown } | null = null;
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/review-cases/${pending.id}`, () => HttpResponse.json(pending)),
      http.post(`${base}/admin/review-cases/${pending.id}/resolutions`, async ({ request }) => {
        seen = { ifMatch: request.headers.get('if-match'), body: await request.json() };
        return HttpResponse.json({ ...pending, estado: 'RESUELTO', version: 4 });
      }),
    );
    const user = userEvent.setup();
    renderApp([`/revision/${pending.id}`]);

    await user.type(await screen.findByLabelText('Motivo'), 'El saldo coincide al recalcular');
    await user.click(screen.getByRole('button', { name: 'Revisar resolución' }));
    await user.click(
      within(
        await screen.findByRole('dialog', { name: 'Revisar la resolución del caso' }),
      ).getByRole('button', {
        name: 'Registrar resolución',
      }),
    );

    await waitFor(() => expect(seen).not.toBeNull());
    expect(seen!.ifMatch).toBe('"v3"');
    expect(seen!.body).toEqual({
      resultado: 'DESCARTADO',
      motivo: 'El saldo coincide al recalcular',
      correccionesIds: [],
    });
  });

  it('exige correcciones al marcar corregido y envía los identificadores', async () => {
    let body: unknown = null;
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/review-cases/${pending.id}`, () => HttpResponse.json(pending)),
      http.post(`${base}/admin/review-cases/${pending.id}/resolutions`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ ...pending, estado: 'RESUELTO', version: 4 });
      }),
    );
    const user = userEvent.setup();
    renderApp([`/revision/${pending.id}`]);

    await user.selectOptions(await screen.findByLabelText('Resultado'), 'CORREGIDO');
    await user.type(screen.getByLabelText('Motivo'), 'Se aplicó el ajuste correspondiente');
    await user.click(screen.getByRole('button', { name: 'Revisar resolución' }));
    expect(
      await screen.findByText(
        'Para marcar el caso como corregido indica al menos una corrección aplicada.',
      ),
    ).toBeVisible();

    await user.type(screen.getByLabelText('Correcciones aplicadas'), `${uuid(40)}\n${uuid(41)}`);
    await user.click(screen.getByRole('button', { name: 'Revisar resolución' }));
    await user.click(
      within(
        await screen.findByRole('dialog', { name: 'Revisar la resolución del caso' }),
      ).getByRole('button', {
        name: 'Registrar resolución',
      }),
    );

    await waitFor(() => expect(body).not.toBeNull());
    expect(body).toEqual({
      resultado: 'CORREGIDO',
      motivo: 'Se aplicó el ajuste correspondiente',
      correccionesIds: [uuid(40), uuid(41)],
    });
  });

  it('un 412 pide recargar y no oculta el formulario', async () => {
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/review-cases/${pending.id}`, () => HttpResponse.json(pending)),
      http.post(`${base}/admin/review-cases/${pending.id}/resolutions`, () =>
        problem(412, 'PRECONDITION_FAILED'),
      ),
    );
    const user = userEvent.setup();
    renderApp([`/revision/${pending.id}`]);

    await user.type(await screen.findByLabelText('Motivo'), 'El saldo coincide al recalcular');
    await user.click(screen.getByRole('button', { name: 'Revisar resolución' }));
    await user.click(
      within(
        await screen.findByRole('dialog', { name: 'Revisar la resolución del caso' }),
      ).getByRole('button', {
        name: 'Registrar resolución',
      }),
    );

    expect(await screen.findByText('El recurso cambió mientras lo editabas')).toBeVisible();
    expect(screen.getByLabelText('Motivo')).toHaveValue('El saldo coincide al recalcular');
  });

  it('un caso resuelto no ofrece formulario', async () => {
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/review-cases/${resolved.id}`, () => HttpResponse.json(resolved)),
    );
    renderApp([`/revision/${resolved.id}`]);

    expect(await screen.findByText('Caso resuelto')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Registrar resolución' })).toBeNull();
  });

  it('informa que el caso no existe', async () => {
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/review-cases/${uuid(404)}`, () => problem(404, 'NOT_FOUND')),
    );
    renderApp([`/revision/${uuid(404)}`]);

    expect(await screen.findByText('Recurso no encontrado')).toBeVisible();
  });
});

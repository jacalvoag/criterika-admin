import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { authenticatedRefresh, base, problem } from '@/test/auth-handlers';
import { privacyRequestFixture, uuid } from '@/test/fixtures';
import { renderApp } from '@/test/render-app';
import { mockServer } from '@/test/server';

const requestId = uuid(9001);

describe('V18 bandeja de privacidad (servidor simulado)', () => {
  it('lista solicitudes y filtra por estado enviando el parámetro', async () => {
    const seen: string[] = [];
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/privacy/requests`, ({ request }) => {
        seen.push(new URL(request.url).searchParams.get('estado') ?? '');
        return HttpResponse.json({
          items: [privacyRequestFixture({ limiteRespuestaEn: '2020-01-01T00:00:00Z' })],
          nextCursor: null,
        });
      }),
    );
    const user = userEvent.setup();
    renderApp(['/privacidad']);

    const table = await screen.findByRole('table', { name: 'Solicitudes de privacidad' });
    expect(within(table).getByRole('link', { name: 'PRIV-2026-0001' })).toBeVisible();
    expect(within(table).getByText('Plazo vencido')).toBeVisible();
    expect(screen.queryByText('titular@example.test')).toBeNull();

    await user.selectOptions(screen.getByLabelText('Estado de la solicitud'), 'RECIBIDA');
    await waitFor(() => expect(seen).toContain('RECIBIDA'));
  });

  it('muestra estado vacío', async () => {
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/privacy/requests`, () =>
        HttpResponse.json({ items: [], nextCursor: null }),
      ),
    );
    renderApp(['/privacidad']);
    expect(await screen.findByText('Sin solicitudes')).toBeVisible();
  });
});

describe('V19 expediente de privacidad (servidor simulado)', () => {
  const detail = (overrides = {}) =>
    http.get(`${base}/admin/privacy/requests/${requestId}`, () =>
      HttpResponse.json(privacyRequestFixture(overrides)),
    );

  it('registra un mensaje con If-Match de la versión y clave de idempotencia', async () => {
    let headers: Headers | null = null;
    let body: unknown = null;
    mockServer.use(
      authenticatedRefresh(),
      detail(),
      http.post(`${base}/admin/privacy/requests/${requestId}/messages`, async ({ request }) => {
        headers = request.headers;
        body = await request.json();
        return HttpResponse.json(
          { id: uuid(1), creadoEn: '2026-11-30T10:00:00Z', mensaje: 'Hola' },
          { status: 201 },
        );
      }),
    );
    const user = userEvent.setup();
    renderApp([`/privacidad/${requestId}`]);

    await screen.findByRole('heading', { name: 'Solicitud PRIV-2026-0001' });
    await user.click(screen.getByRole('tab', { name: 'Mensajes' }));
    await user.type(await screen.findByLabelText('Mensaje'), 'Necesitamos más información.');
    await user.click(screen.getByRole('button', { name: 'Enviar mensaje' }));

    await waitFor(() => expect(body).toEqual({ mensaje: 'Necesitamos más información.' }));
    expect(headers!.get('If-Match')).toBe('"v4"');
    expect(headers!.get('Idempotency-Key')).toBeTruthy();
  });

  it('muestra aviso de conflicto cuando la versión cambió', async () => {
    mockServer.use(
      authenticatedRefresh(),
      detail(),
      http.post(`${base}/admin/privacy/requests/${requestId}/extensions`, () =>
        problem(412, 'PRECONDITION_FAILED'),
      ),
    );
    const user = userEvent.setup();
    renderApp([`/privacidad/${requestId}`]);

    await screen.findByRole('heading', { name: 'Solicitud PRIV-2026-0001' });
    await user.click(screen.getByRole('tab', { name: 'Ampliaciones' }));
    await user.type(
      await screen.findByLabelText('Motivo de la ampliación'),
      'Complejidad del caso.',
    );
    await user.click(screen.getByRole('button', { name: 'Revisar ampliación' }));
    const dialog = await screen.findByRole('dialog', { name: 'Revisar la ampliación de plazo' });
    await user.click(within(dialog).getByRole('button', { name: 'Registrar ampliación' }));

    expect(await screen.findByRole('button', { name: /Recargar/ })).toBeVisible();
  });

  it('muestra folio y cambios antes de registrar la resolución y no envía hasta confirmar', async () => {
    let calls = 0;
    mockServer.use(
      authenticatedRefresh(),
      detail({ estado: 'EN_REVISION' }),
      http.post(`${base}/admin/privacy/requests/${requestId}/resolutions`, () => {
        calls += 1;
        return HttpResponse.json(privacyRequestFixture({ estado: 'EN_REVISION' }));
      }),
    );
    const user = userEvent.setup();
    renderApp([`/privacidad/${requestId}`]);

    await screen.findByRole('heading', { name: 'Solicitud PRIV-2026-0001' });
    await user.click(screen.getByRole('tab', { name: 'Resolución' }));
    await user.type(await screen.findByLabelText('Motivo de la resolución'), 'Datos verificados.');
    await user.type(screen.getByLabelText('Fundamento'), 'Artículo aplicable al caso.');
    await user.click(screen.getByRole('button', { name: 'Agregar rectificación' }));
    await user.type(screen.getByLabelText('Valor de la rectificación 1'), 'Ana Pérez');
    await user.click(screen.getByRole('button', { name: 'Revisar resolución' }));

    const dialog = await screen.findByRole('dialog', { name: 'Revisar la resolución' });
    expect(within(dialog).getByText('PRIV-2026-0001')).toBeVisible();
    expect(within(dialog).getByText('Nombre: Ana Pérez')).toBeVisible();
    expect(within(dialog).getByText('Datos verificados.')).toBeVisible();
    expect(calls).toBe(0);

    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByLabelText('Motivo de la resolución')).toHaveValue('Datos verificados.');
    expect(calls).toBe(0);

    await user.click(screen.getByRole('button', { name: 'Revisar resolución' }));
    const again = await screen.findByRole('dialog', { name: 'Revisar la resolución' });
    await user.click(within(again).getByRole('button', { name: 'Registrar resolución' }));
    await waitFor(() => expect(calls).toBe(1));
  });

  it('exige acreditación para exportar y descarga sin dejar enlace persistente', async () => {
    const create = vi.fn(() => 'blob:privado');
    const revoke = vi.fn();
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke }));
    mockServer.use(
      authenticatedRefresh(),
      detail(),
      http.get(`${base}/admin/privacy/requests/${requestId}/export`, () =>
        HttpResponse.json({ datos: 'x' }, { headers: { 'Cache-Control': 'no-store' } }),
      ),
    );
    const user = userEvent.setup();
    renderApp([`/privacidad/${requestId}`]);

    await screen.findByRole('heading', { name: 'Solicitud PRIV-2026-0001' });
    await user.click(screen.getByRole('tab', { name: 'Exportación' }));
    await user.click(await screen.findByRole('button', { name: 'Descargar JSON' }));

    expect(await screen.findByText('Descarga iniciada')).toBeVisible();
    expect(create).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(revoke).toHaveBeenCalledWith('blob:privado'));
    expect(document.querySelector('a[download]')).toBeNull();
    vi.unstubAllGlobals();
  });

  it('deshabilita la exportación si la identidad no está acreditada', async () => {
    mockServer.use(
      authenticatedRefresh(),
      detail({ identidadVerificada: false, estado: 'VERIFICANDO_IDENTIDAD' }),
    );
    const user = userEvent.setup();
    renderApp([`/privacidad/${requestId}`]);

    await screen.findByRole('heading', { name: 'Solicitud PRIV-2026-0001' });
    await user.click(screen.getByRole('tab', { name: 'Exportación' }));
    expect(await screen.findByRole('button', { name: 'Descargar JSON' })).toBeDisabled();
  });

  it('muestra pasos pendientes y avisos sin afirmar recepción', async () => {
    mockServer.use(
      authenticatedRefresh(),
      detail({
        estado: 'EN_EJECUCION',
        ejecuciones: [
          {
            id: uuid(5),
            solicitudId: requestId,
            estado: 'EN_PROCESO',
            iniciadaEn: '2026-11-29T10:00:00Z',
            completadaEn: null,
            pasosPendientes: ['TERCEROS', 'BLOQUEO_JUSTIFICADO'],
            codigoError: null,
          },
        ],
        avisos: [
          {
            id: uuid(6),
            tipo: 'RESOLUCION',
            estado: 'ENVIADO',
            intentos: 1,
            creadoEn: '2026-11-29T10:00:00Z',
            aceptadoSmtpEn: '2026-11-29T10:01:00Z',
          },
        ],
      }),
    );
    const user = userEvent.setup();
    renderApp([`/privacidad/${requestId}`]);

    await screen.findByRole('heading', { name: 'Solicitud PRIV-2026-0001' });
    await user.click(screen.getByRole('tab', { name: 'Ejecución' }));
    expect(await screen.findByText('Terceros')).toBeVisible();
    expect(screen.getByText('Bloqueo justificado')).toBeVisible();
    expect(screen.getByText('Pendiente de confirmación externa')).toBeVisible();

    await user.click(screen.getByRole('tab', { name: 'Avisos' }));
    expect(await screen.findByText('Aceptado por el servidor de correo')).toBeVisible();
  });
});

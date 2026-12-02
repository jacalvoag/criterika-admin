import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { authenticatedRefresh, base } from '@/test/auth-handlers';
import { auditEventFixture } from '@/test/fixtures';
import { renderApp } from '@/test/render-app';
import { mockServer } from '@/test/server';

const event = auditEventFixture();

describe('V22 auditoría (servidor simulado)', () => {
  it('lista eventos sin motivo ni cambios y abre el detalle en un panel lateral', async () => {
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/audit-events`, () =>
        HttpResponse.json({ items: [event], nextCursor: null }),
      ),
      http.get(`${base}/admin/audit-events/${event.id}`, () => HttpResponse.json(event)),
    );
    const user = userEvent.setup();
    renderApp(['/auditoria']);

    const table = await screen.findByRole('table', { name: 'Eventos de auditoría' });
    expect(within(table).getByText('UNIDAD_PUBLICADA')).toBeVisible();
    expect(within(table).getByText('María Prueba')).toBeVisible();
    expect(screen.queryByText('Motivo registrado del evento')).toBeNull();

    await user.click(within(table).getByRole('button', { name: /^Ver detalle/ }));
    const drawer = await screen.findByRole('dialog', { name: 'Detalle del evento' });
    expect(await within(drawer).findByText('Motivo registrado del evento')).toBeVisible();
    expect(within(drawer).getByText('María Prueba')).toBeVisible();
    expect(within(drawer).getByText(event.administradorId!)).toBeVisible();
    expect(within(drawer).getByText('BORRADOR')).toBeVisible();
    expect(within(drawer).getByText('PUBLICADO')).toBeVisible();
  });

  it('envía los filtros al aplicarlos', async () => {
    const seen: URLSearchParams[] = [];
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/audit-events`, ({ request }) => {
        seen.push(new URL(request.url).searchParams);
        return HttpResponse.json({ items: [], nextCursor: null });
      }),
    );
    const user = userEvent.setup();
    renderApp(['/auditoria']);

    await user.type(await screen.findByLabelText('Acción'), 'LOGIN');
    await user.click(screen.getByRole('button', { name: 'Aplicar filtros' }));
    await waitFor(() => expect(seen.some((params) => params.get('accion') === 'LOGIN')).toBe(true));
    expect(await screen.findByText('Sin eventos')).toBeVisible();
  });
});

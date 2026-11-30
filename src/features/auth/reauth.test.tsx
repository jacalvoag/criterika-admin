import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { renderApp } from '@/test/render-app';
import { authenticatedRefresh, base, problem } from '@/test/auth-handlers';
import { mockServer } from '@/test/server';
import { apiRequest } from '@/shared/http/client';
import { useReauth } from './reauth';

function SensitiveAction() {
  const { runWithReauth } = useReauth();
  const key = '77777777-7777-4777-8777-777777777777';

  const run = () =>
    runWithReauth(() =>
      apiRequest({ path: '/admin/sensitive', method: 'POST', idempotencyKey: key }),
    ).catch(() => undefined);

  return (
    <button type="button" onClick={() => void run()}>
      Acción sensible
    </button>
  );
}

function renderWithAction() {
  return renderApp(['/prueba-reauth'], [{ path: 'prueba-reauth', element: <SensitiveAction /> }]);
}

describe('reautenticación (servidor simulado)', () => {
  it('abre un diálogo accesible, confirma con contraseña y reintenta con la misma clave', async () => {
    const keys: Array<string | null> = [];
    let confirmations = 0;
    mockServer.use(
      authenticatedRefresh(),
      http.post(`${base}/admin/sensitive`, ({ request }) => {
        keys.push(request.headers.get('idempotency-key'));
        if (confirmations === 0) return problem(403, 'REAUTHENTICATION_REQUIRED');
        return HttpResponse.json({ ok: true });
      }),
      http.post(`${base}/auth/reauthentications`, async ({ request }) => {
        const body = (await request.json()) as { contrasena: string };
        expect(body.contrasena).toBe('clave-de-prueba-123');
        confirmations += 1;
        return HttpResponse.json({
          confirmadaEn: '2026-11-30T20:00:00Z',
          validaHasta: '2026-11-30T20:05:00Z',
        });
      }),
    );
    const user = userEvent.setup();
    renderWithAction();

    const trigger = await screen.findByRole('button', { name: 'Acción sensible' });
    await user.click(trigger);

    const dialog = await screen.findByRole('dialog', { name: 'Confirma tu identidad' });
    expect(dialog).toHaveAccessibleDescription(
      /no sustituye la verificación de identidad del titular/,
    );
    await user.type(screen.getByLabelText('Contraseña'), 'clave-de-prueba-123');
    await user.click(screen.getByRole('button', { name: 'Confirmar' }));

    await waitFor(() => expect(keys).toHaveLength(2));
    expect(keys[0]).toBe(keys[1]);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it('cancelar el diálogo no reintenta la operación', async () => {
    let calls = 0;
    mockServer.use(
      authenticatedRefresh(),
      http.post(`${base}/admin/sensitive`, () => {
        calls += 1;
        return problem(403, 'REAUTHENTICATION_REQUIRED');
      }),
    );
    const user = userEvent.setup();
    renderWithAction();

    await user.click(await screen.findByRole('button', { name: 'Acción sensible' }));
    await screen.findByRole('dialog', { name: 'Confirma tu identidad' });
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(calls).toBe(1);
  });

  it('una contraseña incorrecta se informa sin cerrar el diálogo', async () => {
    mockServer.use(
      authenticatedRefresh(),
      http.post(`${base}/admin/sensitive`, () => problem(403, 'REAUTHENTICATION_REQUIRED')),
      http.post(`${base}/auth/reauthentications`, () => problem(401, 'INVALID_CREDENTIALS')),
    );
    const user = userEvent.setup();
    renderWithAction();

    await user.click(await screen.findByRole('button', { name: 'Acción sensible' }));
    await screen.findByRole('dialog', { name: 'Confirma tu identidad' });
    await user.type(screen.getByLabelText('Contraseña'), 'otra-clave-123456');
    await user.click(screen.getByRole('button', { name: 'Confirmar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('La contraseña no es correcta.');
    expect(screen.getByRole('dialog', { name: 'Confirma tu identidad' })).toBeInTheDocument();
  });
});

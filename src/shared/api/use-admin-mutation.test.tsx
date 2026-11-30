import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { base, problem } from '@/test/auth-handlers';
import { renderRoute } from '@/test/render-app';
import { mockServer } from '@/test/server';
import { apiRequest } from '@/shared/http/client';
import { useAdminMutation } from './use-admin-mutation';

function Harness() {
  const mutation = useAdminMutation<{ nombre: string }, { ok: boolean }>({
    request: async (variables, { idempotencyKey }) =>
      (
        await apiRequest<{ ok: boolean }>({
          path: '/admin/things',
          method: 'POST',
          body: variables,
          idempotencyKey,
          ifMatch: '"v1"',
        })
      ).data,
  });

  return (
    <div>
      <button type="button" onClick={() => mutation.mutate({ nombre: 'A' })}>
        Enviar A
      </button>
      <button type="button" onClick={() => mutation.mutate({ nombre: 'B' })}>
        Enviar B
      </button>
      {mutation.conflict ? <p>conflicto</p> : null}
      {mutation.description ? <p>{mutation.description.kind}</p> : null}
      {mutation.isSuccess ? <p>listo</p> : null}
    </div>
  );
}

describe('useAdminMutation (servidor simulado)', () => {
  it('conserva la clave al reintentar la misma intención tras perder la conexión', async () => {
    const keys: Array<string | null> = [];
    mockServer.use(
      http.post(`${base}/admin/things`, ({ request }) => {
        keys.push(request.headers.get('idempotency-key'));
        return keys.length === 1 ? HttpResponse.error() : HttpResponse.json({ ok: true });
      }),
    );
    const user = userEvent.setup();
    renderRoute(<Harness />);

    await user.click(screen.getByRole('button', { name: 'Enviar A' }));
    await screen.findByText('network');
    await user.click(screen.getByRole('button', { name: 'Enviar A' }));

    await screen.findByText('listo');
    expect(keys[0]).toBe(keys[1]);
  });

  it('usa otra clave cuando cambia el contenido de la intención', async () => {
    const keys: Array<string | null> = [];
    mockServer.use(
      http.post(`${base}/admin/things`, ({ request }) => {
        keys.push(request.headers.get('idempotency-key'));
        return HttpResponse.error();
      }),
    );
    const user = userEvent.setup();
    renderRoute(<Harness />);

    await user.click(screen.getByRole('button', { name: 'Enviar A' }));
    await waitFor(() => expect(keys).toHaveLength(1));
    await user.click(screen.getByRole('button', { name: 'Enviar B' }));
    await waitFor(() => expect(keys).toHaveLength(2));

    expect(keys[0]).not.toBe(keys[1]);
  });

  it('marca el 412 como conflicto sin reintentar automáticamente', async () => {
    let calls = 0;
    mockServer.use(
      http.post(`${base}/admin/things`, () => {
        calls += 1;
        return problem(412, 'PRECONDITION_FAILED');
      }),
    );
    const user = userEvent.setup();
    renderRoute(<Harness />);

    await user.click(screen.getByRole('button', { name: 'Enviar A' }));

    expect(await screen.findByText('conflicto')).toBeVisible();
    expect(calls).toBe(1);
  });
});

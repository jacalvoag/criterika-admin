import type * as PlayersApi from './api';
import type * as AuthApi from '@/features/auth/auth-api';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ReauthProvider } from '@/features/auth/reauth';
import { ApiError, NetworkError } from '@/shared/http/problem';
import { Tabs } from '@/shared/ui/Tabs';
import { LegalAcceptances } from './LegalAcceptances';
import { requestLegalAcceptances, type LegalAcceptance } from './api';

vi.mock('./api', async (importOriginal) => ({
  ...(await importOriginal<typeof PlayersApi>()),
  requestLegalAcceptances: vi.fn(),
}));
vi.mock('@/features/auth/auth-api', async (importOriginal) => ({
  ...(await importOriginal<typeof AuthApi>()),
  confirmIdentity: vi.fn().mockResolvedValue({
    confirmadaEn: '2026-12-02T10:00:00Z',
    validaHasta: '2026-12-02T10:05:00Z',
  }),
}));
const request = vi.mocked(requestLegalAcceptances);
const PLAYER = '00000000-0000-4000-8000-000000000001';
const MOTIVO = 'Comprobar la evidencia solicitada por el titular.';
const acceptance = (over: Partial<LegalAcceptance> = {}): LegalAcceptance => ({
  id: 'aceptacion-1',
  usuarioId: PLAYER,
  aceptadaEn: '2026-11-20T12:34:56.789Z',
  ip: '192.0.2.10',
  terminosVersionId: 'terminos-historicos',
  avisoVersionId: 'aviso-historico',
  aceptaTerminos: true,
  reconoceAvisoPresentado: true,
  consienteFinalidadesIds: ['cuenta'],
  terminos: {
    id: 'terminos-historicos',
    version: '1.0',
    publicadoEn: '2026-11-01T12:00:00Z',
    sha256: 'a'.repeat(64),
  },
  aviso: {
    id: 'aviso-historico',
    version: '1.1',
    publicadoEn: '2026-11-02T12:00:00Z',
    sha256: 'b'.repeat(64),
  },
  finalidades: [{ codigo: 'cuenta', descripcion: 'Descripción de la versión aceptada.' }],
  ...over,
});

function show() {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false, throwOnError: false } },
  });
  render(
    <MemoryRouter>
      <QueryClientProvider client={client}>
        <ReauthProvider>
          <Tabs
            label="Expediente"
            tabs={[
              {
                id: 'legal',
                label: 'Aceptaciones legales',
                content: <LegalAcceptances playerId={PLAYER} />,
              },
              { id: 'resumen', label: 'Resumen', content: <p>Resumen del jugador</p> },
            ]}
          />
        </ReauthProvider>
      </QueryClientProvider>
    </MemoryRouter>,
  );
  return { user: userEvent.setup(), client };
}
async function consult(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Consultar aceptaciones legales' }));
  const dialog = screen.getByRole('dialog', { name: 'Consultar aceptaciones legales' });
  await user.type(within(dialog).getByLabelText('Motivo'), MOTIVO);
  await user.click(within(dialog).getByRole('button', { name: 'Consultar historial' }));
}

beforeEach(() => request.mockReset());

describe('Aceptaciones legales del expediente (API simulada)', () => {
  it('exige motivo y muestra las versiones históricas, fecha, IP y finalidades', async () => {
    request.mockResolvedValue({ items: [acceptance()], nextCursor: null });
    const { user, client } = show();
    expect(request).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Consultar aceptaciones legales' }));
    const confirm = screen.getByRole('dialog', { name: 'Consultar aceptaciones legales' });
    await user.click(within(confirm).getByRole('button', { name: 'Consultar historial' }));
    expect(request).not.toHaveBeenCalled();
    await user.type(within(confirm).getByLabelText('Motivo'), MOTIVO);
    await user.click(within(confirm).getByRole('button', { name: 'Consultar historial' }));
    const table = await screen.findByRole('table', { name: 'Aceptaciones legales del jugador' });
    expect(within(table).getByRole('link', { name: 'Versión 1.0' })).toHaveAttribute(
      'href',
      '/documentos-legales/terminos-historicos',
    );
    expect(within(table).getByText('192.0.2.10')).toBeVisible();
    expect(table.querySelector('time')).toHaveAttribute('datetime', '2026-11-20T12:34:56.789Z');
    expect(request.mock.calls[0]).toEqual([
      PLAYER,
      { motivo: MOTIVO, solicitudPrivacidadId: null, limit: 20 },
      expect.any(String),
    ]);
    expect(
      client
        .getMutationCache()
        .getAll()
        .every((m) => m.state.data === undefined),
    ).toBe(true);
    await user.click(within(table).getByRole('button', { name: /^Ver detalle/ }));
    const detail = screen.getByRole('dialog', { name: 'Detalle de aceptación legal' });
    expect(within(detail).getByText(/Descripción de la versión aceptada/)).toBeVisible();
    expect(within(detail).getByText('a'.repeat(64))).toBeVisible();
    expect(within(detail).getByText('2026-11-20T12:34:56.789Z')).toBeVisible();
  });

  it('pagina con el mismo motivo y una nueva clave para la siguiente página; trata la IP depurada', async () => {
    request
      .mockResolvedValueOnce({ items: [acceptance()], nextCursor: 'pagina-2' })
      .mockResolvedValueOnce({
        items: [acceptance({ id: 'aceptacion-2', ip: null })],
        nextCursor: null,
      });
    const { user } = show();
    await consult(user);
    await user.click(await screen.findByRole('button', { name: 'Cargar más aceptaciones' }));
    expect(await screen.findByText('IP depurada conforme a retención')).toBeVisible();
    expect(request.mock.calls[1]?.[1]).toEqual({
      motivo: MOTIVO,
      solicitudPrivacidadId: null,
      limit: 20,
      cursor: 'pagina-2',
    });
    expect(request.mock.calls[1]?.[2]).not.toBe(request.mock.calls[0]?.[2]);
    expect(screen.getAllByRole('button', { name: /^Ver detalle/ })).toHaveLength(2);
    expect(screen.queryByRole('button', { name: 'Cargar más aceptaciones' })).toBeNull();
  });

  it('un error de red conserva la intención y permite reintentar la misma clave', async () => {
    request
      .mockRejectedValueOnce(new NetworkError(true))
      .mockResolvedValueOnce({ items: [], nextCursor: null });
    const { user } = show();
    await consult(user);
    const dialog = screen.getByRole('dialog', { name: 'Consultar aceptaciones legales' });
    expect(await within(dialog).findByRole('alert')).toBeVisible();
    await user.click(within(dialog).getByRole('button', { name: 'Consultar historial' }));
    expect(await screen.findByText('Sin aceptaciones registradas')).toBeVisible();
    expect(request.mock.calls[1]?.[2]).toBe(request.mock.calls[0]?.[2]);
  });

  it('solicita reautenticación cuando el backend exige identidad reciente y conserva la intención', async () => {
    request
      .mockRejectedValueOnce(new ApiError({ status: 403, code: 'REAUTHENTICATION_REQUIRED' }))
      .mockResolvedValueOnce({ items: [], nextCursor: null });
    const { user } = show();
    await consult(user);
    const dialog = await screen.findByRole('dialog', { name: 'Confirma tu identidad' });
    await user.type(within(dialog).getByLabelText('Contraseña'), 'Clave-ficticia-2026');
    await user.click(within(dialog).getByRole('button', { name: 'Confirmar' }));
    expect(await screen.findByText('Sin aceptaciones registradas')).toBeVisible();
    expect(request.mock.calls[1]?.[2]).toBe(request.mock.calls[0]?.[2]);
  });

  it('descarta el historial al abandonar la pestaña y exige una consulta nueva al volver', async () => {
    request.mockResolvedValue({ items: [acceptance()], nextCursor: null });
    const { user } = show();
    await consult(user);
    await screen.findByText('192.0.2.10');
    await user.click(screen.getByRole('tab', { name: 'Resumen' }));
    expect(screen.queryByText('192.0.2.10')).toBeNull();
    await user.click(screen.getByRole('tab', { name: 'Aceptaciones legales' }));
    expect(screen.getByRole('button', { name: 'Consultar aceptaciones legales' })).toBeVisible();
    expect(screen.queryByText('192.0.2.10')).toBeNull();
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('no presenta datos cuando el servidor deniega la consulta', async () => {
    request.mockRejectedValueOnce(new ApiError({ status: 403, code: 'OPERATION_FORBIDDEN' }));
    const { user } = show();
    await consult(user);
    expect(await screen.findByRole('alert')).toBeVisible();
    expect(screen.queryByRole('table')).toBeNull();
    expect(request).toHaveBeenCalledTimes(1);
  });
});

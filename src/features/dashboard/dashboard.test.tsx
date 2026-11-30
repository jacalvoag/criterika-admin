import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { authenticatedRefresh, base, problem } from '@/test/auth-handlers';
import { renderApp } from '@/test/render-app';
import { dashboardFixture, mockServer } from '@/test/server';

describe('V03 inicio y dashboard (servidor simulado)', () => {
  it('muestra identidad y las estadísticas que devuelve el servidor', async () => {
    mockServer.use(authenticatedRefresh());
    renderApp(['/inicio']);

    expect(await screen.findByText('1,234')).toBeVisible();
    expect(screen.getByText('Jugadores', { selector: '.card__label' })).toBeVisible();
    expect(screen.getByText('Solicitudes de privacidad pendientes')).toBeVisible();
    expect(screen.getByText(/Generadas el/)).toBeVisible();
    expect(screen.getByText('Admin de prueba', { selector: 'dd' })).toBeVisible();
    expect(screen.getByText('No hay suspensiones próximas a vencer.')).toBeVisible();
  });

  it('lista suspensiones por vencer con fecha y zona horaria', async () => {
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/dashboard`, () =>
        HttpResponse.json({
          ...dashboardFixture,
          suspensionesPorVencer: [
            {
              id: '0a1b2c3d-0000-4000-8000-00000000d001',
              jugadorId: '0a1b2c3d-0000-4000-8000-00000000e001',
              tipo: 'TEMPORAL',
              motivo: 'Motivo de prueba suficiente',
              administradorId: '0a1b2c3d-0000-4000-8000-00000000a001',
              inicio: '2026-11-20T12:00:00Z',
              venceEn: '2026-12-01T12:00:00Z',
              levantadaEn: null,
              vigente: true,
              version: 1,
            },
          ],
        }),
      ),
    );
    renderApp(['/inicio']);

    const table = await screen.findByRole('table', { name: 'Suspensiones por vencer' });
    expect(table).toBeVisible();
    expect(screen.getByRole('link', { name: 'Ver expediente' })).toHaveAttribute(
      'href',
      '/jugadores/0a1b2c3d-0000-4000-8000-00000000e001',
    );
    expect(screen.queryByText('Motivo de prueba suficiente')).not.toBeInTheDocument();
  });

  it('no inventa ceros cuando falla la consulta y permite reintentar', async () => {
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/dashboard`, () => problem(503, 'SERVICE_UNAVAILABLE')),
    );
    renderApp(['/inicio']);

    expect(await screen.findByRole('alert')).toHaveTextContent('Servicio no disponible');
    expect(screen.queryByText('Jugadores', { selector: '.card__label' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeVisible();
  });

  it('informa permiso denegado para las estadísticas sin ocultar la identidad', async () => {
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/dashboard`, () => problem(403, 'FORBIDDEN')),
    );
    renderApp(['/inicio']);

    expect(await screen.findByText('Estadísticas no disponibles')).toBeVisible();
    expect(screen.getByText('Admin de prueba', { selector: 'dd' })).toBeVisible();
  });
});

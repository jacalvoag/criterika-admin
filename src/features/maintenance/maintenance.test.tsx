import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { authenticatedRefresh, base } from '@/test/auth-handlers';
import { renderApp } from '@/test/render-app';
import { mockServer } from '@/test/server';

describe('V23 mantenimiento (servidor simulado)', () => {
  it('muestra el estado real de las tareas sin controles de ejecución', async () => {
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/maintenance/status`, () =>
        HttpResponse.json({
          tareas: [
            ['INTENTOS', 'OK', 0, null],
            ['DEPURACION', 'PENDIENTE', 4, null],
            ['INCONSISTENCIAS', 'ERROR', 1, 'REVIEW_FAILED'],
            ['INACTIVIDAD', 'OK', 0, null],
            ['ELIMINACIONES', 'OK', 0, null],
          ].map(([nombre, estado, pendientes, codigoError]) => ({
            nombre,
            estado,
            pendientes,
            codigoError,
            ultimaEjecucionEn: '2026-11-30T05:00:00Z',
            ultimoExitoEn: estado === 'ERROR' ? null : '2026-11-30T05:00:00Z',
          })),
        }),
      ),
    );
    renderApp(['/mantenimiento']);

    const table = await screen.findByRole('table', { name: 'Tareas de mantenimiento' });
    expect(within(table).getByText('REVIEW_FAILED')).toBeVisible();
    expect(within(table).getByText('Con error')).toBeVisible();
    expect(screen.getByText('Tareas con incidencias')).toBeVisible();
    expect(screen.queryByRole('button', { name: /ejecutar/i })).toBeNull();
  });
});

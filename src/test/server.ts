import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

export const dashboardFixture = {
  jugadores: 1234,
  unidadesPublicadas: 5,
  nivelesPublicados: 20,
  sancionesVigentes: 2,
  suspensionesPorVencer: [] as unknown[],
  casosPendientes: 3,
  solicitudesPrivacidadPendientes: 1,
  generadoEn: '2026-11-30T20:00:00Z',
};

export const defaultHandlers = [
  http.get('http://api.test/api/v1/admin/dashboard', () => HttpResponse.json(dashboardFixture)),
];

export const mockServer = setupServer(...defaultHandlers);

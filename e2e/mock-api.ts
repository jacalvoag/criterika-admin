import type { Page, Route } from '@playwright/test';
import {
  activityFixture,
  adminPlayerFixture,
  auditEventFixture,
  cardFixture,
  legalDocumentFixture,
  levelFixture,
  playerFixture,
  reviewCaseFixture,
  sanctionFixture,
  privacyRequestFixture,
  termFixture,
  unitFixture,
  uuid,
} from '../src/test/fixtures';

export const LONG_NAME =
  'Nombre extraordinariamente largo de una unidad de aprendizaje sobre privacidad algorítmica y protección de datos personales';
export const LONG_TOKEN = 'identificador_muy_largo_sin_espacios_'.repeat(4);

const session = {
  accessToken: 'token-e2e-'.padEnd(40, 'x'),
  tokenType: 'Bearer',
  accessExpiresIn: 900,
  sessionExpiresAt: '2026-12-31T06:00:00Z',
  sessionId: uuid(1),
  administrador: {
    id: uuid(2),
    nombre: 'Administrador con un nombre bastante largo',
    rol: 'ADMINISTRADOR',
  },
};

export const ids = {
  unit: uuid(1001),
  level: uuid(3001),
  memoryActivity: uuid(4001),
  questionActivity: uuid(4002),
  boardActivity: uuid(4003),
  term: uuid(2001),
  player: uuid(6001),
  request: uuid(9001),
  legal: uuid(9501),
  card: uuid(5001),
};

const units = [
  unitFixture({ id: ids.unit, nombre: LONG_NAME, nivelesIds: [ids.level], estado: 'PUBLICADO' }),
  unitFixture({ id: uuid(1002), nombre: 'Privacidad', orden: 2 }),
  unitFixture({
    id: uuid(1003),
    nombre: 'Propiedad intelectual',
    orden: 3,
    estructuraFijada: true,
  }),
];

const level = levelFixture({
  id: ids.level,
  unidadId: ids.unit,
  nombre: LONG_NAME,
  terminosIds: [ids.term],
});

const memoryActivity = activityFixture({
  id: ids.memoryActivity,
  nivelId: ids.level,
  instrucciones: 'Encuentra las parejas '.repeat(6),
  contenido: {
    tipo: 'MEMORAMA',
    parejas: [
      { id: uuid(61), izquierda: LONG_NAME, derecha: LONG_TOKEN },
      { id: uuid(62), izquierda: 'Clave', derecha: 'Secreto' },
    ],
  } as never,
  criterio: { tipo: 'MEMORAMA', erroresPorPareja: 2 } as never,
});

const boardActivity = activityFixture({
  id: ids.boardActivity,
  nivelId: ids.level,
  posicion: 3,
  contenido: {
    tipo: 'SOPA_LETRAS',
    palabras: [
      { id: uuid(91), texto: 'PRIVACIDAD' },
      { id: uuid(92), texto: 'CONSENTIMIENTO' },
    ],
  } as never,
  criterio: { tipo: 'SOPA_LETRAS' } as never,
  generacion: {
    id: uuid(95),
    actividadId: ids.boardActivity,
    tipo: 'SOPA_LETRAS',
    filas: 6,
    columnas: 14,
    cuadricula: [
      'PRIVACIDAD#AB',
      'RC#XYZQWERTYU',
      'OONSENTIMIENT',
      'ST#ABCDEFGHIJ',
      'KLMNOPQRSTUV#',
      'WXYZABCDEFGHI',
    ].map((row) => row.padEnd(14, 'Z')),
    ubicaciones: [
      {
        palabraId: uuid(91),
        textoNormalizado: 'PRIVACIDAD',
        inicio: { fila: 0, columna: 0 },
        orientacion: 'HORIZONTAL',
      },
    ],
    aprobada: false,
    generadaEn: '2026-11-30T12:00:00Z',
  } as never,
});

const questionActivity = activityFixture({
  id: ids.questionActivity,
  nivelId: ids.level,
  posicion: 2,
  contenido: {
    tipo: 'PREGUNTAS',
    preguntas: [
      {
        id: uuid(81),
        enunciado: '¿Qué es un dato personal? '.repeat(4),
        opciones: [
          { id: uuid(82), texto: 'Información de una persona identificable' },
          { id: uuid(83), texto: 'Cualquier número' },
        ],
        opcionCorrectaId: uuid(82),
        explicacion: 'Identifica a una persona.',
        pista: null,
      },
    ],
  } as never,
  criterio: { tipo: 'PREGUNTAS', porcentajeMinimo: 80 } as never,
});

const terms = [
  termFixture({
    id: ids.term,
    nombre: LONG_NAME,
    categoria: 'Datos personales',
    estado: 'PUBLICADO',
  }),
  termFixture({ id: uuid(2002), nombre: 'Consentimiento', estado: 'BORRADOR' }),
];

const players = [
  playerFixture({ id: ids.player, nombreVisible: LONG_NAME }),
  playerFixture({ id: uuid(6002), nombreVisible: 'Mariana López', estado: 'SUSPENDIDA' }),
];

const dashboard = {
  jugadores: 128,
  unidadesPublicadas: 6,
  nivelesPublicados: 30,
  sancionesVigentes: 2,
  casosPendientes: 3,
  solicitudesPrivacidadPendientes: 1,
  suspensionesPorVencer: [],
  generadoEn: '2026-12-02T12:00:00Z',
};

function json(route: Route, body: unknown, status = 200) {
  return route.fulfill({
    status,
    contentType: status >= 400 ? 'application/problem+json' : 'application/json',
    body: JSON.stringify(body),
  });
}

function problem(route: Route, status: number, code: string) {
  return json(route, { type: 'about:blank', title: code, status, code }, status);
}

export async function mockAnonymous(page: Page) {
  await page.route('**/api/v1/**', (route) => problem(route, 401, 'AUTHENTICATION_REQUIRED'));
}

export async function mockApi(page: Page) {
  await page.route('**/api/v1/**', (route) => {
    const { pathname } = new URL(route.request().url());
    const path = pathname.split('/api/v1')[1] ?? '';
    switch (path) {
      case '/admin/auth/refresh':
        return json(route, session);
      case '/admin/dashboard':
        return json(route, dashboard);
      case '/admin/units':
        return json(route, { items: units, nextCursor: null, versionCatalogo: 7 });
      case `/admin/units/${ids.unit}`:
        return json(route, units[0]);
      case `/admin/units/${ids.unit}/levels`:
        return json(route, { items: [level], version: 4 });
      case `/admin/units/${ids.unit}/card`:
        return json(route, cardFixture({ unidadId: ids.unit }));
      case `/admin/levels/${ids.level}`:
        return json(route, level);
      case `/admin/levels/${ids.level}/activities`:
        return json(route, { items: [memoryActivity, questionActivity], version: 6 });
      case `/admin/activities/${ids.memoryActivity}`:
        return json(route, memoryActivity);
      case `/admin/activities/${ids.boardActivity}`:
        return json(route, boardActivity);
      case `/admin/activities/${ids.questionActivity}`:
        return json(route, questionActivity);
      case '/admin/terms':
        return json(route, { items: terms, nextCursor: null });
      case `/admin/terms/${ids.term}`:
        return json(route, terms[0]);
      case '/admin/players':
        return json(route, { items: players, nextCursor: null });
      case `/admin/players/${ids.player}`:
        return json(route, adminPlayerFixture({ id: ids.player, nombreVisible: LONG_NAME }));
      case `/admin/players/${ids.player}/gem-movements`:
        return json(route, { items: [], nextCursor: null });
      case '/admin/privacy/requests':
        return json(route, {
          items: [privacyRequestFixture({ id: ids.request })],
          nextCursor: null,
        });
      case `/admin/privacy/requests/${ids.request}`:
        return json(
          route,
          privacyRequestFixture({
            id: ids.request,
            nombreSolicitante: LONG_NAME,
            correoNotificaciones: `${'titular'.repeat(8)}@example.test`,
          }),
        );
      case '/admin/legal/documents':
        return json(route, {
          items: [legalDocumentFixture({ id: ids.legal, version: LONG_TOKEN })],
          nextCursor: null,
        });
      case `/admin/legal/documents/${ids.legal}`:
        return json(route, legalDocumentFixture({ id: ids.legal, version: LONG_TOKEN }));
      case `/admin/cards/${ids.card}`:
        return json(route, cardFixture({ id: ids.card, unidadId: ids.unit }));
      case `/admin/players/${ids.player}/sanctions`:
        return json(route, {
          items: [sanctionFixture({ jugadorId: ids.player, motivo: LONG_NAME })],
          nextCursor: null,
        });
      case '/admin/review-cases':
        return json(route, { items: [reviewCaseFixture()], nextCursor: null });
      case `/admin/review-cases/${reviewCaseFixture().id}`:
        return json(route, reviewCaseFixture());
      case '/admin/maintenance/status':
        return json(route, {
          tareas: [
            ['INTENTOS', 'OK', 0, null],
            ['DEPURACION', 'PENDIENTE', 4, null],
            ['INCONSISTENCIAS', 'ERROR', 1, 'REVIEW_FAILED'],
          ].map(([nombre, estado, pendientes, codigoError]) => ({
            nombre,
            estado,
            pendientes,
            codigoError,
            ultimaEjecucionEn: '2026-11-30T05:00:00Z',
            ultimoExitoEn: estado === 'ERROR' ? null : '2026-11-30T05:00:00Z',
          })),
        });
      case '/admin/audit-events':
        return json(route, {
          items: [auditEventFixture({ accion: LONG_TOKEN, recursoTipo: LONG_TOKEN })],
          nextCursor: null,
        });
      default:
        return problem(route, 404, 'NOT_FOUND');
    }
  });
}

export const routes: { name: string; path: string; heading: RegExp }[] = [
  { name: 'inicio', path: '/inicio', heading: /Inicio|Panel|Bienvenid/i },
  { name: 'unidades', path: '/unidades', heading: /Unidades/ },
  { name: 'unidad', path: `/unidades/${ids.unit}`, heading: /./ },
  { name: 'niveles', path: `/unidades/${ids.unit}/niveles`, heading: /Niveles/ },
  { name: 'nivel', path: `/niveles/${ids.level}`, heading: /./ },
  { name: 'actividad-memorama', path: `/actividades/${ids.memoryActivity}`, heading: /Actividad/ },
  {
    name: 'actividad-preguntas',
    path: `/actividades/${ids.questionActivity}`,
    heading: /Actividad/,
  },
  {
    name: 'actividad-nueva',
    path: `/niveles/${ids.level}/actividades/nueva`,
    heading: /Nueva actividad/,
  },
  { name: 'diccionario', path: '/diccionario', heading: /Diccionario/ },
  { name: 'termino', path: `/diccionario/${ids.term}`, heading: /./ },
  { name: 'jugadores', path: '/jugadores', heading: /Jugadores/ },
  { name: 'jugador', path: `/jugadores/${ids.player}`, heading: /./ },
  { name: 'privacidad', path: '/privacidad', heading: /Privacidad|Solicitudes/ },
  { name: 'privacidad-detalle', path: `/privacidad/${ids.request}`, heading: /./ },
  { name: 'documentos', path: '/documentos-legales', heading: /Documentos/ },
  { name: 'documento-nuevo', path: '/documentos-legales/nuevo', heading: /./ },
  { name: 'documento', path: `/documentos-legales/${ids.legal}`, heading: /./ },
  { name: 'auditoria', path: '/auditoria', heading: /Auditor/ },
  { name: 'tablero', path: `/actividades/${ids.boardActivity}/tablero`, heading: /./ },
  { name: 'carta', path: `/unidades/${ids.unit}/carta`, heading: /./ },
  { name: 'evoluciones', path: `/cartas/${ids.card}/evoluciones`, heading: /./ },
  { name: 'sanciones', path: `/jugadores/${ids.player}/sanciones`, heading: /./ },
  { name: 'casos', path: '/revision', heading: /./ },
  { name: 'caso', path: `/revision/${uuid(8501)}`, heading: /./ },
  { name: 'mantenimiento', path: '/mantenimiento', heading: /./ },
];

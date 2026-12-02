import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import type { Schema } from '@/api/types';
import { authenticatedRefresh, base, problem } from '@/test/auth-handlers';
import { activityFixture, levelFixture, uuid } from '@/test/fixtures';
import { renderApp } from '@/test/render-app';
import { mockServer } from '@/test/server';

const levelId = uuid(7);

function memoryActivity(overrides: Partial<Schema<'AdminActivity'>> = {}) {
  return activityFixture({
    id: uuid(50),
    nivelId: levelId,
    version: 4,
    instrucciones: 'Encuentra las parejas',
    contenido: {
      tipo: 'MEMORAMA',
      parejas: [
        { id: uuid(61), izquierda: 'Dato', derecha: 'Información' },
        { id: uuid(62), izquierda: 'Clave', derecha: 'Secreto' },
      ],
    },
    criterio: { tipo: 'MEMORAMA', erroresPorPareja: 2 },
    ...overrides,
  });
}

function boardActivity(generacion: Schema<'BoardGeneration'> | null) {
  return activityFixture({
    id: uuid(51),
    nivelId: levelId,
    version: 8,
    contenido: {
      tipo: 'CRUCIGRAMA',
      palabras: [
        { id: uuid(71), palabra: 'ley', pista: 'Norma' },
        { id: uuid(72), palabra: 'ética', pista: 'Moral' },
      ],
      tablero: { filas: 5, columnas: 5 },
    },
    criterio: { tipo: 'CRUCIGRAMA', comprobacionesIncorrectasPermitidas: 3 },
    generacion,
  });
}

function generationFixture(overrides: Partial<Schema<'BoardGeneration'>> = {}) {
  return {
    id: uuid(90),
    actividadId: uuid(51),
    tipo: 'CRUCIGRAMA',
    filas: 2,
    columnas: 3,
    cuadricula: ['LEY', '#A#'],
    ubicaciones: [
      {
        palabraId: uuid(71),
        textoNormalizado: 'LEY',
        inicio: { fila: 0, columna: 0 },
        orientacion: 'HORIZONTAL',
      },
    ],
    aprobada: false,
    generadaEn: '2026-11-30T20:00:00Z',
    ...overrides,
  } as Schema<'BoardGeneration'>;
}

describe('V08 editor de actividad (servidor simulado)', () => {
  function levelHandlers(version = 5) {
    return [
      http.get(`${base}/admin/levels/${levelId}/activities`, () =>
        HttpResponse.json({ items: [], version }),
      ),
      http.get(`${base}/admin/levels/${levelId}`, () =>
        HttpResponse.json(levelFixture({ id: levelId })),
      ),
    ];
  }

  it('valida la forma antes de enviar', async () => {
    mockServer.use(authenticatedRefresh(), ...levelHandlers());
    const user = userEvent.setup();
    renderApp([`/niveles/${levelId}/actividades/nueva`]);

    await user.click(await screen.findByRole('button', { name: 'Crear actividad' }));

    expect(await screen.findByText('Escribe las instrucciones.')).toBeVisible();
    expect(screen.getAllByText('Escribe el texto.').length).toBeGreaterThan(0);
  });

  it('crea un memorama con If-Match del nivel y abre la actividad', async () => {
    let seen: { headers: Headers; body: Record<string, unknown> } | null = null;
    mockServer.use(
      authenticatedRefresh(),
      ...levelHandlers(5),
      http.post(`${base}/admin/levels/${levelId}/activities`, async ({ request }) => {
        seen = {
          headers: request.headers,
          body: (await request.json()) as Record<string, unknown>,
        };
        return HttpResponse.json(memoryActivity(), { status: 201 });
      }),
      http.get(`${base}/admin/activities/${uuid(50)}`, () => HttpResponse.json(memoryActivity())),
    );
    const user = userEvent.setup();
    const { router } = renderApp([`/niveles/${levelId}/actividades/nueva`]);

    await user.type(await screen.findByLabelText('Instrucciones'), 'Encuentra las parejas');
    await user.type(screen.getByLabelText('Carta A 1'), 'Dato');
    await user.type(screen.getByLabelText('Carta B 1'), 'Información');
    await user.type(screen.getByLabelText('Carta A 2'), 'Clave');
    await user.type(screen.getByLabelText('Carta B 2'), 'Secreto');
    await user.click(screen.getByRole('button', { name: 'Crear actividad' }));

    await waitFor(() => expect(router.state.location.pathname).toBe(`/actividades/${uuid(50)}`));
    expect(seen!.headers.get('if-match')).toBe('"v5"');
    expect(seen!.headers.get('idempotency-key')).toBeTruthy();
    expect(seen!.body).toMatchObject({
      instrucciones: 'Encuentra las parejas',
      criterio: { tipo: 'MEMORAMA', erroresPorPareja: 2 },
      contenido: {
        tipo: 'MEMORAMA',
        parejas: [
          { id: expect.any(String), izquierda: 'Dato', derecha: 'Información' },
          { id: expect.any(String), izquierda: 'Clave', derecha: 'Secreto' },
        ],
      },
    });
  });

  it('arma preguntas con la opción correcta marcada', async () => {
    let body: Record<string, unknown> | null = null;
    mockServer.use(
      authenticatedRefresh(),
      ...levelHandlers(),
      http.post(`${base}/admin/levels/${levelId}/activities`, async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json(memoryActivity(), { status: 201 });
      }),
      http.get(`${base}/admin/activities/${uuid(50)}`, () => HttpResponse.json(memoryActivity())),
    );
    const user = userEvent.setup();
    renderApp([`/niveles/${levelId}/actividades/nueva`]);

    await user.selectOptions(await screen.findByLabelText('Tipo de actividad'), 'PREGUNTAS');
    await user.type(screen.getByLabelText('Instrucciones'), 'Responde');
    await user.type(screen.getByLabelText('Enunciado 1'), '¿Qué es un dato personal?');
    await user.type(screen.getByLabelText('Opción 1 de la pregunta 1'), 'Cualquier número');
    await user.type(
      screen.getByLabelText('Opción 2 de la pregunta 1'),
      'Información de una persona',
    );
    await user.click(
      screen.getByRole('radio', { name: 'Respuesta correcta: opción 2 de la pregunta 1' }),
    );
    await user.type(screen.getByLabelText('Explicación 1'), 'Identifica a una persona.');
    await user.click(screen.getByRole('button', { name: 'Crear actividad' }));

    await waitFor(() => expect(body).not.toBeNull());
    const content = body!.contenido as {
      tipo: string;
      preguntas: { opciones: { id: string }[]; opcionCorrectaId: string; pista: unknown }[];
    };
    expect(content.tipo).toBe('PREGUNTAS');
    expect(content.preguntas[0]!.opcionCorrectaId).toBe(content.preguntas[0]!.opciones[1]!.id);
    expect(content.preguntas[0]!.pista).toBeNull();
    expect(body!.criterio).toEqual({ tipo: 'PREGUNTAS', porcentajeMinimo: 80 });
  });

  it('mueve el foco al agregar y quitar parejas', async () => {
    mockServer.use(authenticatedRefresh(), ...levelHandlers());
    const user = userEvent.setup();
    renderApp([`/niveles/${levelId}/actividades/nueva`]);

    await screen.findByLabelText('Carta A 1');
    await user.click(screen.getByRole('button', { name: 'Agregar pareja' }));
    await waitFor(() => expect(screen.getByLabelText('Carta A 3')).toHaveFocus());
    expect(screen.getByText(/Pareja agregada\. Ahora hay 3\./)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Quitar pareja 3' }));
    await waitFor(() => expect(screen.getByLabelText('Carta A 2')).toHaveFocus());
    expect(screen.getByText(/Pareja 3 eliminada\. Quedan 2\./)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Quitar pareja 2' })).toBeDisabled();
  });

  it('carga la actividad y guarda con If-Match de la actividad', async () => {
    let seen: { headers: Headers; body: Record<string, unknown> } | null = null;
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/activities/${uuid(50)}`, () => HttpResponse.json(memoryActivity())),
      http.patch(`${base}/admin/activities/${uuid(50)}`, async ({ request }) => {
        seen = {
          headers: request.headers,
          body: (await request.json()) as Record<string, unknown>,
        };
        return HttpResponse.json(memoryActivity({ version: 5 }));
      }),
    );
    const user = userEvent.setup();
    renderApp([`/actividades/${uuid(50)}`]);

    expect(await screen.findByLabelText('Carta A 1')).toHaveValue('Dato');
    const instructions = screen.getByLabelText('Instrucciones');
    await user.clear(instructions);
    await user.type(instructions, 'Nuevas instrucciones');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => expect(seen).not.toBeNull());
    expect(seen!.headers.get('if-match')).toBe('"v4"');
    expect(seen!.body.instrucciones).toBe('Nuevas instrucciones');
    expect(seen!.body.contenido).toMatchObject({
      parejas: [{ id: uuid(61) }, { id: uuid(62) }],
    });
  });

  it('un 412 conserva lo escrito y ofrece recargar', async () => {
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/activities/${uuid(50)}`, () => HttpResponse.json(memoryActivity())),
      http.patch(`${base}/admin/activities/${uuid(50)}`, () => problem(412, 'PRECONDITION_FAILED')),
    );
    const user = userEvent.setup();
    renderApp([`/actividades/${uuid(50)}`]);

    const instructions = await screen.findByLabelText('Instrucciones');
    await user.clear(instructions);
    await user.type(instructions, 'Mi cambio');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(await screen.findByText('El recurso cambió mientras lo editabas')).toBeVisible();
    expect(screen.getByLabelText('Instrucciones')).toHaveValue('Mi cambio');
  });

  it('muestra los errores del servidor por ruta', async () => {
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/activities/${uuid(50)}`, () => HttpResponse.json(memoryActivity())),
      http.patch(`${base}/admin/activities/${uuid(50)}`, () =>
        problem(422, 'INVALID_REQUEST', {
          errors: [
            {
              path: 'contenido.parejas.0.izquierda',
              code: 'DUPLICATE',
              message: 'Texto repetido.',
            },
          ],
        }),
      ),
    );
    const user = userEvent.setup();
    renderApp([`/actividades/${uuid(50)}`]);

    const instructions = await screen.findByLabelText('Instrucciones');
    await user.type(instructions, ' extra');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    const field = await screen.findByLabelText('Carta A 1');
    await waitFor(() => expect(field).toBeInvalid());
    expect(field).toHaveAccessibleDescription('Texto repetido.');
    expect(screen.getByLabelText('Carta A 2')).toBeValid();
  });

  it('retira la actividad del borrador y vuelve al nivel', async () => {
    let ifMatch: string | null = null;
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/activities/${uuid(50)}`, () => HttpResponse.json(memoryActivity())),
      http.get(`${base}/admin/levels/${levelId}`, () =>
        HttpResponse.json(levelFixture({ id: levelId })),
      ),
      http.get(`${base}/admin/levels/${levelId}/activities`, () =>
        HttpResponse.json({ items: [], version: 6 }),
      ),
      http.delete(`${base}/admin/activities/${uuid(50)}`, ({ request }) => {
        ifMatch = request.headers.get('if-match');
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const user = userEvent.setup();
    const { router } = renderApp([`/actividades/${uuid(50)}`]);

    await user.click(await screen.findByRole('button', { name: 'Retirar actividad' }));
    const dialog = await screen.findByRole('dialog', { name: 'Retirar actividad' });
    await user.click(within(dialog).getByRole('button', { name: 'Retirar' }));

    await waitFor(() => expect(router.state.location.pathname).toBe(`/niveles/${levelId}`));
    expect(ifMatch).toBe('"v4"');
  });

  it('en crucigramas enlaza a la revisión del tablero', async () => {
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/activities/${uuid(51)}`, () =>
        HttpResponse.json(boardActivity(null)),
      ),
    );
    renderApp([`/actividades/${uuid(51)}`]);

    expect(await screen.findByText(/Aún no hay un tablero generado/)).toBeVisible();
    expect(screen.getByRole('link', { name: 'Revisar tablero' })).toHaveAttribute(
      'href',
      `/actividades/${uuid(51)}/tablero`,
    );
    expect(screen.getByLabelText('Filas')).toHaveValue(5);
  });
});

describe('V09 revisión de tablero (servidor simulado)', () => {
  it('genera un tablero con If-Match y muestra distribución y soluciones', async () => {
    let seen: Headers | null = null;
    let generated = false;
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/activities/${uuid(51)}`, () =>
        HttpResponse.json(boardActivity(generated ? generationFixture() : null)),
      ),
      http.post(`${base}/admin/activities/${uuid(51)}/board-generations`, ({ request }) => {
        seen = request.headers;
        generated = true;
        return HttpResponse.json(generationFixture(), { status: 201 });
      }),
    );
    const user = userEvent.setup();
    renderApp([`/actividades/${uuid(51)}/tablero`]);

    await user.click(await screen.findByRole('button', { name: 'Generar tablero' }));

    const table = await screen.findByRole('table', { name: 'Ubicaciones de las palabras' });
    expect(within(table).getByText('LEY')).toBeVisible();
    expect(within(table).getByText('Fila 1, columna 1')).toBeVisible();
    expect(screen.getByRole('table', { name: 'Distribución generada' })).toBeVisible();
    expect(seen!.get('if-match')).toBe('"v8"');
    expect(seen!.get('idempotency-key')).toBeTruthy();
  });

  it('aprueba solo la generación vigente', async () => {
    let body: unknown = null;
    let ifMatch: string | null = null;
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/activities/${uuid(51)}`, () =>
        HttpResponse.json(boardActivity(generationFixture())),
      ),
      http.post(`${base}/admin/activities/${uuid(51)}/board-approval`, async ({ request }) => {
        body = await request.json();
        ifMatch = request.headers.get('if-match');
        return HttpResponse.json(boardActivity(generationFixture({ aprobada: true })));
      }),
    );
    const user = userEvent.setup();
    renderApp([`/actividades/${uuid(51)}/tablero`]);

    await user.click(await screen.findByRole('button', { name: 'Aprobar esta distribución' }));
    const dialog = await screen.findByRole('dialog', { name: 'Aprobar distribución' });
    await user.click(within(dialog).getByRole('button', { name: 'Aprobar' }));

    await waitFor(() => expect(body).not.toBeNull());
    expect(body).toEqual({ generacionId: uuid(90) });
    expect(ifMatch).toBe('"v8"');
  });

  it('muestra el rechazo cuando no hay distribución válida', async () => {
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/activities/${uuid(51)}`, () =>
        HttpResponse.json(boardActivity(null)),
      ),
      http.post(`${base}/admin/activities/${uuid(51)}/board-generations`, () =>
        problem(422, 'BOARD_NOT_GENERATABLE', {
          detail: 'No se encontró una distribución válida con esos datos.',
        }),
      ),
    );
    const user = userEvent.setup();
    renderApp([`/actividades/${uuid(51)}/tablero`]);

    await user.click(await screen.findByRole('button', { name: 'Generar tablero' }));

    expect(
      await screen.findByText('No se encontró una distribución válida con esos datos.'),
    ).toBeVisible();
  });

  it('un 412 al aprobar pide recargar', async () => {
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/activities/${uuid(51)}`, () =>
        HttpResponse.json(boardActivity(generationFixture())),
      ),
      http.post(`${base}/admin/activities/${uuid(51)}/board-approval`, () =>
        problem(412, 'PRECONDITION_FAILED'),
      ),
    );
    const user = userEvent.setup();
    renderApp([`/actividades/${uuid(51)}/tablero`]);

    await user.click(await screen.findByRole('button', { name: 'Aprobar esta distribución' }));
    const dialog = await screen.findByRole('dialog', { name: 'Aprobar distribución' });
    await user.click(within(dialog).getByRole('button', { name: 'Aprobar' }));

    expect(await screen.findByText('El recurso cambió mientras lo editabas')).toBeVisible();
  });

  it('indica que otros tipos no usan tablero', async () => {
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/activities/${uuid(50)}`, () => HttpResponse.json(memoryActivity())),
    );
    renderApp([`/actividades/${uuid(50)}/tablero`]);

    expect(await screen.findByText('No aplica')).toBeVisible();
  });
});

import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { authenticatedRefresh, base, problem } from '@/test/auth-handlers';
import { activityFixture, levelFixture, termFixture, unitFixture, uuid } from '@/test/fixtures';
import { renderApp } from '@/test/render-app';
import { mockServer } from '@/test/server';

const unit = unitFixture({ id: uuid(10), nombre: 'Unidad X', version: 9 });
const levelA = levelFixture({ id: uuid(1), unidadId: unit.id, nombre: 'Nivel A', orden: 1 });
const levelB = levelFixture({
  id: uuid(2),
  unidadId: unit.id,
  nombre: 'Nivel B',
  orden: 2,
  estado: 'PUBLICADO',
  tieneCambiosSinPublicar: true,
});

function unitHandlers(resource = unit, levels = [levelA, levelB], version = 9) {
  return [
    http.get(`${base}/admin/units/${resource.id}`, () => HttpResponse.json(resource)),
    http.get(`${base}/admin/units/${resource.id}/levels`, () =>
      HttpResponse.json({ items: levels, version }),
    ),
  ];
}

describe('V06 niveles de una unidad (servidor simulado)', () => {
  it('lista niveles con tipo, estado y cambios del borrador', async () => {
    mockServer.use(authenticatedRefresh(), ...unitHandlers());
    renderApp([`/unidades/${unit.id}/niveles`]);

    const table = await screen.findByRole('table', { name: 'Niveles' });
    expect(within(table).getByRole('link', { name: 'Nivel A' })).toHaveAttribute(
      'href',
      `/niveles/${uuid(1)}`,
    );
    expect(within(table).getByText('Publicado')).toBeVisible();
    expect(within(table).getByText('Cambios sin publicar')).toBeVisible();
  });

  it('crea un nivel con If-Match de la unidad', async () => {
    let seen: { headers: Headers; body: unknown } | null = null;
    mockServer.use(
      authenticatedRefresh(),
      ...unitHandlers(unit, []),
      http.post(`${base}/admin/units/${unit.id}/levels`, async ({ request }) => {
        seen = { headers: request.headers, body: await request.json() };
        return HttpResponse.json(levelA, { status: 201 });
      }),
    );
    const user = userEvent.setup();
    renderApp([`/unidades/${unit.id}/niveles`]);

    await user.type(await screen.findByLabelText('Nombre'), 'Nivel final');
    await user.selectOptions(screen.getByLabelText('Tipo'), 'FINAL_UNIDAD');
    await user.click(screen.getByRole('button', { name: 'Crear nivel' }));

    await waitFor(() => expect(seen).not.toBeNull());
    expect(seen!.headers.get('if-match')).toBe('"v9"');
    expect(seen!.headers.get('idempotency-key')).toBeTruthy();
    expect(seen!.body).toEqual({ nombre: 'Nivel final', tipo: 'FINAL_UNIDAD' });
  });

  it('reordena con el conjunto completo y If-Match de la unidad', async () => {
    let seen: { headers: Headers; body: unknown } | null = null;
    mockServer.use(
      authenticatedRefresh(),
      ...unitHandlers(),
      http.post(`${base}/admin/units/${unit.id}/levels/order`, async ({ request }) => {
        seen = { headers: request.headers, body: await request.json() };
        return HttpResponse.json({ items: [levelB, levelA], version: 10 });
      }),
    );
    const user = userEvent.setup();
    renderApp([`/unidades/${unit.id}/niveles`]);
    await screen.findByRole('table', { name: 'Niveles' });

    await user.click(screen.getByRole('button', { name: 'Reordenar' }));
    await user.click(screen.getByRole('button', { name: 'Bajar Nivel A' }));
    await user.click(screen.getByRole('button', { name: 'Guardar orden' }));

    await waitFor(() => expect(seen).not.toBeNull());
    expect(seen!.headers.get('if-match')).toBe('"v9"');
    expect(seen!.body).toEqual({ idsOrdenados: [uuid(2), uuid(1)] });
  });

  it('con estructura fijada no ofrece crear ni reordenar', async () => {
    const fixed = unitFixture({ ...unit, estructuraFijada: true });
    mockServer.use(authenticatedRefresh(), ...unitHandlers(fixed));
    renderApp([`/unidades/${unit.id}/niveles`]);

    expect(await screen.findByText('Estructura fijada')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Reordenar' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Crear nivel' })).toBeNull();
  });

  it('muestra el rechazo STRUCTURE_LOCKED del servidor', async () => {
    mockServer.use(
      authenticatedRefresh(),
      ...unitHandlers(unit, []),
      http.post(`${base}/admin/units/${unit.id}/levels`, () =>
        problem(409, 'STRUCTURE_LOCKED', { detail: 'La unidad ya fue utilizada.' }),
      ),
    );
    const user = userEvent.setup();
    renderApp([`/unidades/${unit.id}/niveles`]);

    await user.type(await screen.findByLabelText('Nombre'), 'Otro');
    await user.click(screen.getByRole('button', { name: 'Crear nivel' }));

    expect(await screen.findByText('La unidad ya fue utilizada.')).toBeVisible();
  });
});

describe('V07 editor de nivel (servidor simulado)', () => {
  const level = levelFixture({
    id: uuid(7),
    unidadId: unit.id,
    nombre: 'Editable',
    version: 5,
    terminosIds: [uuid(100)],
  });
  const terms = [
    termFixture({ id: uuid(100), nombre: 'Privacidad', estado: 'PUBLICADO' }),
    termFixture({ id: uuid(101), nombre: 'Consentimiento', estado: 'PUBLICADO' }),
  ];

  function editorHandlers(resource = level, activities = [activityFixture({ nivelId: level.id })]) {
    return [
      http.get(`${base}/admin/levels/${resource.id}`, () => HttpResponse.json(resource)),
      http.get(`${base}/admin/units/${resource.unidadId}`, () => HttpResponse.json(unit)),
      http.get(`${base}/admin/levels/${resource.id}/activities`, () =>
        HttpResponse.json({ items: activities, version: resource.version }),
      ),
      http.get(`${base}/admin/terms`, () => HttpResponse.json({ items: terms, nextCursor: null })),
    ];
  }

  it('muestra revisión publicada, términos y composición incompleta', async () => {
    mockServer.use(
      authenticatedRefresh(),
      ...editorHandlers(levelFixture({ ...level, revisionPublicada: 3 })),
    );
    renderApp([`/niveles/${level.id}`]);

    expect(await screen.findByText(/La revisión publicada vigente es la 3/)).toBeVisible();
    expect(await screen.findByText('Composición incompleta')).toBeVisible();
    expect(await screen.findByRole('checkbox', { name: /Privacidad/ })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: /Consentimiento/ })).not.toBeChecked();
  });

  it('guarda solo los campos modificados con If-Match del nivel', async () => {
    let seen: { headers: Headers; body: unknown } | null = null;
    mockServer.use(
      authenticatedRefresh(),
      ...editorHandlers(),
      http.patch(`${base}/admin/levels/${level.id}`, async ({ request }) => {
        seen = { headers: request.headers, body: await request.json() };
        return HttpResponse.json({ ...level, version: 6 });
      }),
    );
    const user = userEvent.setup();
    renderApp([`/niveles/${level.id}`]);

    await user.click(await screen.findByRole('checkbox', { name: /Consentimiento/ }));
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => expect(seen).not.toBeNull());
    expect(seen!.headers.get('if-match')).toBe('"v5"');
    expect(seen!.body).toEqual({ terminosIds: [uuid(100), uuid(101)] });
  });

  it('un 412 conserva lo escrito y ofrece recargar', async () => {
    mockServer.use(
      authenticatedRefresh(),
      ...editorHandlers(),
      http.patch(`${base}/admin/levels/${level.id}`, () => problem(412, 'PRECONDITION_FAILED')),
    );
    const user = userEvent.setup();
    renderApp([`/niveles/${level.id}`]);

    const name = await screen.findByLabelText('Nombre');
    await user.clear(name);
    await user.type(name, 'Mi cambio');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(await screen.findByText('El recurso cambió mientras lo editabas')).toBeVisible();
    expect(screen.getByLabelText('Nombre')).toHaveValue('Mi cambio');
  });

  it('reordena actividades con If-Match', async () => {
    const first = activityFixture({ id: uuid(41), nivelId: level.id, posicion: 1 });
    const second = activityFixture({
      id: uuid(42),
      nivelId: level.id,
      posicion: 2,
      instrucciones: 'Segunda actividad',
    });
    let seen: { headers: Headers; body: unknown } | null = null;
    mockServer.use(
      authenticatedRefresh(),
      ...editorHandlers(level, [first, second]),
      http.post(`${base}/admin/levels/${level.id}/activities/order`, async ({ request }) => {
        seen = { headers: request.headers, body: await request.json() };
        return HttpResponse.json({ items: [second, first], version: 6 });
      }),
    );
    const user = userEvent.setup();
    renderApp([`/niveles/${level.id}`]);

    await user.click(await screen.findByRole('button', { name: 'Reordenar actividades' }));
    await user.click(screen.getByRole('button', { name: 'Bajar actividad 1' }));
    await user.click(screen.getByRole('button', { name: 'Guardar orden de actividades' }));

    await waitFor(() => expect(seen).not.toBeNull());
    expect(seen!.headers.get('if-match')).toBe('"v5"');
    expect(seen!.body).toEqual({ idsOrdenados: [uuid(42), uuid(41)] });
  });

  it('publica con motivo e If-Match y muestra el rechazo del servidor', async () => {
    let attempts = 0;
    mockServer.use(
      authenticatedRefresh(),
      ...editorHandlers(),
      http.post(`${base}/admin/levels/${level.id}/publish`, async ({ request }) => {
        attempts += 1;
        expect(request.headers.get('if-match')).toBe('"v5"');
        return problem(422, 'INVALID_REQUEST', {
          detail: 'El nivel necesita al menos tres actividades.',
        });
      }),
    );
    const user = userEvent.setup();
    renderApp([`/niveles/${level.id}`]);

    await user.click(await screen.findByRole('button', { name: 'Publicar' }));
    const dialog = await screen.findByRole('dialog', { name: 'Publicar nivel' });
    await user.type(within(dialog).getByLabelText('Motivo'), 'Contenido revisado y completo');
    await user.click(within(dialog).getByRole('button', { name: 'Publicar' }));

    expect(
      await within(dialog).findByText('El nivel necesita al menos tres actividades.'),
    ).toBeVisible();
    expect(attempts).toBe(1);
  });

  it('un publicado con cambios ofrece publicar revisión y deshabilitar', async () => {
    mockServer.use(
      authenticatedRefresh(),
      ...editorHandlers(
        levelFixture({
          ...level,
          estado: 'PUBLICADO',
          tieneCambiosSinPublicar: true,
          revisionPublicada: 2,
        }),
      ),
    );
    renderApp([`/niveles/${level.id}`]);

    expect(await screen.findByRole('button', { name: 'Publicar revisión' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Deshabilitar' })).toBeVisible();
  });

  it('elimina un borrador y vuelve a los niveles de la unidad', async () => {
    mockServer.use(
      authenticatedRefresh(),
      ...editorHandlers(),
      http.get(`${base}/admin/units/${unit.id}/levels`, () =>
        HttpResponse.json({ items: [], version: 9 }),
      ),
      http.delete(
        `${base}/admin/levels/${level.id}`,
        () => new HttpResponse(null, { status: 204 }),
      ),
    );
    const user = userEvent.setup();
    const { router } = renderApp([`/niveles/${level.id}`]);

    await user.click(await screen.findByRole('button', { name: 'Eliminar borrador' }));
    const dialog = await screen.findByRole('dialog', { name: 'Eliminar borrador' });
    await user.click(within(dialog).getByRole('button', { name: 'Eliminar' }));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`/unidades/${unit.id}/niveles`),
    );
  });

  it('informa que el nivel no existe', async () => {
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/levels/${uuid(404)}`, () => problem(404, 'NOT_FOUND')),
    );
    renderApp([`/niveles/${uuid(404)}`]);

    expect(await screen.findByText('Recurso no encontrado')).toBeVisible();
  });
});

import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { authenticatedRefresh, base, problem } from '@/test/auth-handlers';
import { unitFixture, uuid } from '@/test/fixtures';
import { renderApp } from '@/test/render-app';
import { mockServer } from '@/test/server';

const unitA = unitFixture({ id: uuid(1), nombre: 'Unidad A', orden: 1, estructuraFijada: true });
const unitB = unitFixture({ id: uuid(2), nombre: 'Unidad B', orden: 2 });
const unitC = unitFixture({ id: uuid(3), nombre: 'Unidad C', orden: 3 });

function listHandler(items = [unitA, unitB, unitC], versionCatalogo = 7) {
  return http.get(`${base}/admin/units`, () =>
    HttpResponse.json({ items, nextCursor: null, versionCatalogo }),
  );
}

describe('V04 listado de unidades (servidor simulado)', () => {
  it('muestra estados, estructura y enlaces al detalle', async () => {
    mockServer.use(authenticatedRefresh(), listHandler());
    renderApp(['/unidades']);

    const table = await screen.findByRole('table', { name: 'Unidades' });
    expect(within(table).getByRole('link', { name: 'Unidad A' })).toHaveAttribute(
      'href',
      `/unidades/${uuid(1)}`,
    );
    expect(within(table).getByText('Fijada')).toBeVisible();
    expect(within(table).getAllByText('Borrador')).toHaveLength(3);
  });

  it('no deja el título de la vista anterior mientras carga el detalle', async () => {
    mockServer.use(
      authenticatedRefresh(),
      listHandler(),
      http.get(`${base}/admin/units/${uuid(2)}`, async () => {
        await delay(150);
        return HttpResponse.json(unitB);
      }),
    );
    const user = userEvent.setup();
    renderApp(['/unidades']);

    await waitFor(() => expect(document.title).toBe('Unidades · Criterika · Panel administrativo'));
    await user.click(await screen.findByRole('link', { name: 'Unidad B' }));

    await waitFor(() => expect(document.title).toBe('Criterika · Panel administrativo'));
    await waitFor(() => expect(document.title).toContain('Unidad B'));
    const announcer = screen
      .getAllByRole('status')
      .find((node) => node.textContent?.includes('Unidad B'));
    expect(announcer).toBeDefined();
  });

  it('usa un título descriptivo cuando el recurso no existe y no duplica el aviso', async () => {
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/units/${uuid(40)}`, () => problem(404, 'NOT_FOUND')),
    );
    renderApp([`/unidades/${uuid(40)}`]);

    await screen.findByRole('alert');
    await waitFor(() =>
      expect(document.title).toBe('Recurso no encontrado · Criterika · Panel administrativo'),
    );
    expect(screen.getAllByText('Recurso no encontrado')).toHaveLength(1);
  });

  it('muestra el estado vacío', async () => {
    mockServer.use(authenticatedRefresh(), listHandler([]));
    renderApp(['/unidades']);

    expect(await screen.findByText('Aún no hay unidades')).toBeVisible();
  });

  it('crea una unidad con Idempotency-Key y abre su editor', async () => {
    let seen: { headers: Headers; body: unknown } | null = null;
    mockServer.use(
      authenticatedRefresh(),
      listHandler([]),
      http.post(`${base}/admin/units`, async ({ request }) => {
        seen = { headers: request.headers, body: await request.json() };
        return HttpResponse.json(unitFixture({ id: uuid(9), nombre: 'Nueva' }), { status: 201 });
      }),
      http.get(`${base}/admin/units/${uuid(9)}`, () =>
        HttpResponse.json(unitFixture({ id: uuid(9), nombre: 'Nueva' })),
      ),
    );
    const user = userEvent.setup();
    const { router } = renderApp(['/unidades']);

    await user.type(await screen.findByLabelText('Nombre'), 'Nueva');
    await user.type(screen.getByLabelText('Descripción'), 'Texto');
    await user.click(screen.getByRole('button', { name: 'Crear unidad' }));

    await waitFor(() => expect(router.state.location.pathname).toBe(`/unidades/${uuid(9)}`));
    expect(seen!.headers.get('idempotency-key')).toBeTruthy();
    expect(seen!.body).toEqual({ nombre: 'Nueva', descripcion: 'Texto' });
  });

  it('asocia errores del servidor a los campos', async () => {
    mockServer.use(
      authenticatedRefresh(),
      listHandler([]),
      http.post(`${base}/admin/units`, () =>
        problem(422, 'INVALID_REQUEST', {
          errors: [
            { path: 'nombre', code: 'DUPLICATE', message: 'Ya existe una unidad con ese nombre.' },
          ],
        }),
      ),
    );
    const user = userEvent.setup();
    renderApp(['/unidades']);

    await user.type(await screen.findByLabelText('Nombre'), 'Repetida');
    await user.type(screen.getByLabelText('Descripción'), 'Texto');
    await user.click(screen.getByRole('button', { name: 'Crear unidad' }));

    expect(await screen.findByText('Ya existe una unidad con ese nombre.')).toBeVisible();
    expect(screen.getByLabelText('Nombre')).toBeInvalid();
  });

  it('reordena enviando el conjunto completo con If-Match del catálogo', async () => {
    let seen: { headers: Headers; body: unknown } | null = null;
    mockServer.use(
      authenticatedRefresh(),
      listHandler(),
      http.post(`${base}/admin/units/order`, async ({ request }) => {
        seen = { headers: request.headers, body: await request.json() };
        return HttpResponse.json({
          items: [unitA, unitC, unitB],
          nextCursor: null,
          versionCatalogo: 8,
        });
      }),
    );
    const user = userEvent.setup();
    renderApp(['/unidades']);
    await screen.findByRole('table', { name: 'Unidades' });

    await user.click(screen.getByRole('button', { name: 'Reordenar' }));
    expect(screen.getByRole('button', { name: 'Subir Unidad A' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Bajar Unidad B' }));
    await user.click(screen.getByRole('button', { name: 'Guardar orden' }));

    await waitFor(() => expect(seen).not.toBeNull());
    expect(seen!.headers.get('if-match')).toBe('"v7"');
    expect(seen!.headers.get('idempotency-key')).toBeTruthy();
    expect(seen!.body).toEqual({ idsOrdenados: [uuid(1), uuid(3), uuid(2)] });
  });

  it('conserva el foco en el elemento movido y anuncia su posición', async () => {
    mockServer.use(authenticatedRefresh(), listHandler());
    const user = userEvent.setup();
    renderApp(['/unidades']);
    await screen.findByRole('table', { name: 'Unidades' });

    await user.click(screen.getByRole('button', { name: 'Reordenar' }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Subir Unidad B' })).toHaveFocus(),
    );

    await user.click(screen.getByRole('button', { name: 'Bajar Unidad B' }));
    expect(screen.getByRole('button', { name: 'Bajar Unidad B' })).toBeDisabled();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Subir Unidad B' })).toHaveFocus(),
    );
    expect(screen.getByText(/Unidad B ahora está en la posición 3 de 3/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Reordenar' })).toHaveFocus());
  });

  it('un 412 al reordenar pide recargar y no sobrescribe', async () => {
    mockServer.use(
      authenticatedRefresh(),
      listHandler(),
      http.post(`${base}/admin/units/order`, () => problem(412, 'PRECONDITION_FAILED')),
    );
    const user = userEvent.setup();
    renderApp(['/unidades']);
    await screen.findByRole('table', { name: 'Unidades' });

    await user.click(screen.getByRole('button', { name: 'Reordenar' }));
    await user.click(screen.getByRole('button', { name: 'Guardar orden' }));

    expect(await screen.findByText('El recurso cambió mientras lo editabas')).toBeVisible();
  });
});

describe('V05 editor de unidad (servidor simulado)', () => {
  const unit = unitFixture({
    id: uuid(5),
    nombre: 'Editable',
    version: 4,
    advertencias: ['Falta carta publicada.'],
  });

  function detail(resource = unit) {
    return http.get(`${base}/admin/units/${resource.id}`, () => HttpResponse.json(resource));
  }

  it('muestra advertencias y estructura fijada', async () => {
    mockServer.use(
      authenticatedRefresh(),
      detail(unitFixture({ ...unit, estructuraFijada: true })),
    );
    renderApp([`/unidades/${unit.id}`]);

    expect(await screen.findByText('Estructura fijada')).toBeVisible();
    expect(screen.getByText('Falta carta publicada.')).toBeVisible();
  });

  it('guarda cambios con If-Match de la versión cargada', async () => {
    let seen: { headers: Headers; body: unknown } | null = null;
    mockServer.use(
      authenticatedRefresh(),
      detail(),
      http.patch(`${base}/admin/units/${unit.id}`, async ({ request }) => {
        seen = { headers: request.headers, body: await request.json() };
        return HttpResponse.json({ ...unit, nombre: 'Renombrada', version: 5 });
      }),
    );
    const user = userEvent.setup();
    renderApp([`/unidades/${unit.id}`]);

    const name = await screen.findByLabelText('Nombre');
    await user.clear(name);
    await user.type(name, 'Renombrada');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => expect(seen).not.toBeNull());
    expect(seen!.headers.get('if-match')).toBe('"v4"');
    expect(seen!.body).toEqual({ nombre: 'Renombrada', descripcion: 'Descripción de prueba' });
  });

  it('ante un 412 conserva lo escrito y ofrece recargar', async () => {
    mockServer.use(
      authenticatedRefresh(),
      detail(),
      http.patch(`${base}/admin/units/${unit.id}`, () => problem(412, 'PRECONDITION_FAILED')),
    );
    const user = userEvent.setup();
    renderApp([`/unidades/${unit.id}`]);

    const name = await screen.findByLabelText('Nombre');
    await user.clear(name);
    await user.type(name, 'Mi cambio');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(await screen.findByText('El recurso cambió mientras lo editabas')).toBeVisible();
    expect(screen.getByLabelText('Nombre')).toHaveValue('Mi cambio');
  });

  it('publica con motivo obligatorio e If-Match', async () => {
    let seen: { headers: Headers; body: unknown } | null = null;
    mockServer.use(
      authenticatedRefresh(),
      detail(),
      http.post(`${base}/admin/units/${unit.id}/publish`, async ({ request }) => {
        seen = { headers: request.headers, body: await request.json() };
        return HttpResponse.json({ ...unit, estado: 'PUBLICADO', version: 5 });
      }),
    );
    const user = userEvent.setup();
    renderApp([`/unidades/${unit.id}`]);

    await user.click(await screen.findByRole('button', { name: 'Publicar' }));
    const dialog = await screen.findByRole('dialog', { name: 'Publicar unidad' });
    await user.click(within(dialog).getByRole('button', { name: 'Publicar' }));
    expect(within(dialog).getByText('Escribe entre 10 y 500 caracteres.')).toBeVisible();
    await user.type(within(dialog).getByLabelText('Motivo'), 'Contenido revisado y completo');
    await user.click(within(dialog).getByRole('button', { name: 'Publicar' }));

    await waitFor(() => expect(seen).not.toBeNull());
    expect(seen!.headers.get('if-match')).toBe('"v4"');
    expect(seen!.body).toEqual({ motivo: 'Contenido revisado y completo' });
  });

  it('muestra el motivo de rechazo del servidor al eliminar una unidad usada', async () => {
    mockServer.use(
      authenticatedRefresh(),
      detail(),
      http.delete(`${base}/admin/units/${unit.id}`, () =>
        problem(409, 'STRUCTURE_IN_USE', {
          detail: 'La unidad ya fue utilizada y no puede eliminarse.',
        }),
      ),
    );
    const user = userEvent.setup();
    renderApp([`/unidades/${unit.id}`]);

    await user.click(await screen.findByRole('button', { name: 'Eliminar borrador' }));
    const dialog = await screen.findByRole('dialog', { name: 'Eliminar borrador' });
    await user.click(within(dialog).getByRole('button', { name: 'Eliminar' }));

    expect(
      await within(dialog).findByText('La unidad ya fue utilizada y no puede eliminarse.'),
    ).toBeVisible();
  });

  it('elimina un borrador y vuelve al listado', async () => {
    mockServer.use(
      authenticatedRefresh(),
      detail(),
      listHandler([]),
      http.delete(`${base}/admin/units/${unit.id}`, () => new HttpResponse(null, { status: 204 })),
    );
    const user = userEvent.setup();
    const { router } = renderApp([`/unidades/${unit.id}`]);

    await user.click(await screen.findByRole('button', { name: 'Eliminar borrador' }));
    const dialog = await screen.findByRole('dialog', { name: 'Eliminar borrador' });
    await user.click(within(dialog).getByRole('button', { name: 'Eliminar' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/unidades'));
  });

  it('informa que el recurso no existe', async () => {
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/units/${uuid(404)}`, () => problem(404, 'NOT_FOUND')),
    );
    renderApp([`/unidades/${uuid(404)}`]);

    expect(await screen.findByText('Recurso no encontrado')).toBeVisible();
  });
});

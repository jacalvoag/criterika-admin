import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { authenticatedRefresh, base, problem } from '@/test/auth-handlers';
import { termFixture, uuid } from '@/test/fixtures';
import { renderApp } from '@/test/render-app';
import { mockServer } from '@/test/server';

const termA = termFixture({ id: uuid(1), nombre: 'Privacidad', estado: 'PUBLICADO' });
const termB = termFixture({
  id: uuid(2),
  nombre: 'Consentimiento',
  categoria: 'Legal',
  tieneCambiosSinPublicar: true,
});

describe('V10 diccionario (servidor simulado)', () => {
  it('lista términos con estado y cambios sin publicar', async () => {
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/terms`, () =>
        HttpResponse.json({ items: [termA, termB], nextCursor: null }),
      ),
    );
    renderApp(['/diccionario']);

    const table = await screen.findByRole('table', { name: 'Términos' });
    expect(within(table).getByRole('link', { name: 'Privacidad' })).toHaveAttribute(
      'href',
      `/diccionario/${uuid(1)}`,
    );
    expect(within(table).getByText('Publicado')).toBeVisible();
    expect(within(table).getByText('Sin publicar')).toBeVisible();
  });

  it('busca enviando el texto como parámetro q', async () => {
    const seen: (string | null)[] = [];
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/terms`, ({ request }) => {
        const q = new URL(request.url).searchParams.get('q');
        seen.push(q);
        return HttpResponse.json({ items: q ? [termB] : [termA, termB], nextCursor: null });
      }),
    );
    const user = userEvent.setup();
    renderApp(['/diccionario']);

    await screen.findByRole('table', { name: 'Términos' });
    await user.type(screen.getByLabelText('Buscar término'), 'consent');
    await user.click(screen.getByRole('button', { name: 'Buscar' }));

    await waitFor(() => expect(seen).toContain('consent'));
    expect(await screen.findByRole('link', { name: 'Consentimiento' })).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Privacidad' })).toBeNull();
  });

  it('anuncia el resultado de la búsqueda sin mover el foco', async () => {
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/terms`, ({ request }) => {
        const q = new URL(request.url).searchParams.get('q');
        return HttpResponse.json({ items: q ? [] : [termA, termB], nextCursor: null });
      }),
    );
    const user = userEvent.setup();
    renderApp(['/diccionario']);

    await screen.findByRole('table', { name: 'Términos' });
    await user.type(screen.getByLabelText('Buscar término'), 'zzz');
    await user.click(screen.getByRole('button', { name: 'Buscar' }));

    expect(
      await screen.findByText(/No hay términos que coincidan con la búsqueda/),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Buscar' })).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'Limpiar' }));
    expect(await screen.findByText(/Filtros limpiados\. 2 términos cargados/)).toBeInTheDocument();
  });

  it('muestra vacío sin resultados', async () => {
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/terms`, () => HttpResponse.json({ items: [], nextCursor: null })),
    );
    renderApp(['/diccionario']);

    expect(await screen.findByText('Aún no hay términos')).toBeVisible();
  });

  it('carga más con el cursor', async () => {
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/terms`, ({ request }) => {
        const cursor = new URL(request.url).searchParams.get('cursor');
        return cursor
          ? HttpResponse.json({ items: [termB], nextCursor: null })
          : HttpResponse.json({ items: [termA], nextCursor: 'c2' });
      }),
    );
    const user = userEvent.setup();
    renderApp(['/diccionario']);

    await user.click(await screen.findByRole('button', { name: 'Cargar más' }));
    expect(await screen.findByRole('link', { name: 'Consentimiento' })).toBeVisible();
  });
});

describe('V11 editor de término (servidor simulado)', () => {
  it('crea un término y abre su editor', async () => {
    let seen: { headers: Headers; body: unknown } | null = null;
    mockServer.use(
      authenticatedRefresh(),
      http.post(`${base}/admin/terms`, async ({ request }) => {
        seen = { headers: request.headers, body: await request.json() };
        return HttpResponse.json(termFixture({ id: uuid(9) }), { status: 201 });
      }),
      http.get(`${base}/admin/terms/${uuid(9)}`, () =>
        HttpResponse.json(termFixture({ id: uuid(9) })),
      ),
    );
    const user = userEvent.setup();
    const { router } = renderApp(['/diccionario/nuevo']);

    await user.type(await screen.findByLabelText('Nombre'), 'Privacidad');
    await user.type(screen.getByLabelText('Categoría'), 'Datos');
    await user.type(screen.getByLabelText('Definición'), 'Definición');
    await user.type(screen.getByLabelText('Ejemplo'), 'Ejemplo');
    await user.click(screen.getByRole('button', { name: 'Crear término' }));

    await waitFor(() => expect(router.state.location.pathname).toBe(`/diccionario/${uuid(9)}`));
    expect(seen!.headers.get('idempotency-key')).toBeTruthy();
    expect(seen!.body).toEqual({
      nombre: 'Privacidad',
      categoria: 'Datos',
      definicion: 'Definición',
      ejemplo: 'Ejemplo',
      fuenteUrl: null,
    });
  });

  it('valida campos obligatorios y URL antes de enviar', async () => {
    const user = userEvent.setup();
    mockServer.use(authenticatedRefresh());
    renderApp(['/diccionario/nuevo']);

    await user.type(await screen.findByLabelText('Fuente (URL, opcional)'), 'no es url');
    await user.click(screen.getByRole('button', { name: 'Crear término' }));

    expect(await screen.findByText('Escribe un nombre.')).toBeVisible();
    expect(screen.getByText('Escribe una definición.')).toBeVisible();
    expect(screen.getByText('Escribe una URL válida con https://.')).toBeVisible();
  });

  it('asocia errores del servidor a los campos', async () => {
    mockServer.use(
      authenticatedRefresh(),
      http.post(`${base}/admin/terms`, () =>
        problem(422, 'INVALID_REQUEST', {
          errors: [{ path: 'nombre', code: 'DUPLICATE', message: 'Ya existe ese término.' }],
        }),
      ),
    );
    const user = userEvent.setup();
    renderApp(['/diccionario/nuevo']);

    await user.type(await screen.findByLabelText('Nombre'), 'Privacidad');
    await user.type(screen.getByLabelText('Categoría'), 'Datos');
    await user.type(screen.getByLabelText('Definición'), 'Definición');
    await user.type(screen.getByLabelText('Ejemplo'), 'Ejemplo');
    await user.click(screen.getByRole('button', { name: 'Crear término' }));

    expect(await screen.findByText('Ya existe ese término.')).toBeVisible();
  });

  it('guarda correcciones con If-Match de la versión cargada', async () => {
    const term = termFixture({ id: uuid(5), version: 6, estado: 'PUBLICADO' });
    let seen: { headers: Headers; body: unknown } | null = null;
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/terms/${term.id}`, () => HttpResponse.json(term)),
      http.patch(`${base}/admin/terms/${term.id}`, async ({ request }) => {
        seen = { headers: request.headers, body: await request.json() };
        return HttpResponse.json({ ...term, version: 7, tieneCambiosSinPublicar: true });
      }),
    );
    const user = userEvent.setup();
    renderApp([`/diccionario/${term.id}`]);

    const definition = await screen.findByLabelText('Definición');
    await user.clear(definition);
    await user.type(definition, 'Nueva definición');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => expect(seen).not.toBeNull());
    expect(seen!.headers.get('if-match')).toBe('"v6"');
    expect(seen!.body).toMatchObject({ definicion: 'Nueva definición', fuenteUrl: null });
  });

  it('ante un 412 conserva lo escrito y ofrece recargar', async () => {
    const term = termFixture({ id: uuid(5) });
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/terms/${term.id}`, () => HttpResponse.json(term)),
      http.patch(`${base}/admin/terms/${term.id}`, () => problem(412, 'PRECONDITION_FAILED')),
    );
    const user = userEvent.setup();
    renderApp([`/diccionario/${term.id}`]);

    const name = await screen.findByLabelText('Nombre');
    await user.clear(name);
    await user.type(name, 'Mi cambio');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(await screen.findByText('El recurso cambió mientras lo editabas')).toBeVisible();
    expect(screen.getByLabelText('Nombre')).toHaveValue('Mi cambio');
  });

  it('publica un borrador con motivo', async () => {
    const term = termFixture({ id: uuid(5), version: 2 });
    let seen: { headers: Headers; body: unknown } | null = null;
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/terms/${term.id}`, () => HttpResponse.json(term)),
      http.post(`${base}/admin/terms/${term.id}/publish`, async ({ request }) => {
        seen = { headers: request.headers, body: await request.json() };
        return HttpResponse.json({ ...term, estado: 'PUBLICADO', version: 3 });
      }),
    );
    const user = userEvent.setup();
    renderApp([`/diccionario/${term.id}`]);

    await user.click(await screen.findByRole('button', { name: 'Publicar' }));
    const dialog = await screen.findByRole('dialog', { name: 'Publicar término' });
    await user.type(within(dialog).getByLabelText('Motivo'), 'Definición revisada y completa');
    await user.click(within(dialog).getByRole('button', { name: 'Publicar' }));

    await waitFor(() => expect(seen).not.toBeNull());
    expect(seen!.headers.get('if-match')).toBe('"v2"');
    expect(seen!.body).toEqual({ motivo: 'Definición revisada y completa' });
  });

  it('un publicado con correcciones ofrece publicar y deshabilitar', async () => {
    const term = termFixture({
      id: uuid(5),
      estado: 'PUBLICADO',
      tieneCambiosSinPublicar: true,
    });
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/terms/${term.id}`, () => HttpResponse.json(term)),
    );
    renderApp([`/diccionario/${term.id}`]);

    expect(await screen.findByRole('button', { name: 'Publicar correcciones' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Deshabilitar' })).toBeVisible();
    expect(
      screen.getByText('Cambios sin publicar', { selector: 'strong, h2, h3, p' }),
    ).toBeVisible();
  });

  it('habilita un término deshabilitado', async () => {
    const term = termFixture({ id: uuid(5), estado: 'DESHABILITADO', version: 4 });
    let called = false;
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/terms/${term.id}`, () => HttpResponse.json(term)),
      http.post(`${base}/admin/terms/${term.id}/enable`, () => {
        called = true;
        return HttpResponse.json({ ...term, estado: 'PUBLICADO', version: 5 });
      }),
    );
    const user = userEvent.setup();
    renderApp([`/diccionario/${term.id}`]);

    await user.click(await screen.findByRole('button', { name: 'Habilitar' }));
    const dialog = await screen.findByRole('dialog', { name: 'Volver a habilitar término' });
    await user.type(within(dialog).getByLabelText('Motivo'), 'Ya fue corregido el contenido');
    await user.click(within(dialog).getByRole('button', { name: 'Habilitar' }));

    await waitFor(() => expect(called).toBe(true));
  });

  it('elimina un borrador y vuelve al listado', async () => {
    const term = termFixture({ id: uuid(5), version: 2 });
    let ifMatch: string | null = null;
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/terms/${term.id}`, () => HttpResponse.json(term)),
      http.get(`${base}/admin/terms`, () => HttpResponse.json({ items: [], nextCursor: null })),
      http.delete(`${base}/admin/terms/${term.id}`, ({ request }) => {
        ifMatch = request.headers.get('if-match');
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const user = userEvent.setup();
    const { router } = renderApp([`/diccionario/${term.id}`]);

    await user.click(await screen.findByRole('button', { name: 'Eliminar borrador' }));
    const dialog = await screen.findByRole('dialog', { name: 'Eliminar borrador' });
    await user.click(within(dialog).getByRole('button', { name: 'Eliminar' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/diccionario'));
    expect(ifMatch).toBe('"v2"');
  });

  it('informa que el término no existe', async () => {
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/terms/${uuid(404)}`, () => problem(404, 'NOT_FOUND')),
    );
    renderApp([`/diccionario/${uuid(404)}`]);

    expect(await screen.findByText('Recurso no encontrado')).toBeVisible();
  });
});

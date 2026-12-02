import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authenticatedRefresh, base, problem } from '@/test/auth-handlers';
import { cardFixture, unitFixture, uuid } from '@/test/fixtures';
import { renderApp } from '@/test/render-app';
import { mockServer } from '@/test/server';

const unit = unitFixture({ id: uuid(10), nombre: 'Unidad X', version: 9 });
const card = cardFixture({ id: uuid(20), unidadId: unit.id, version: 6 });

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => 'blob:vista-previa');
  URL.revokeObjectURL = vi.fn();
});

function unitHandler() {
  return http.get(`${base}/admin/units/${unit.id}`, () => HttpResponse.json(unit));
}

function pngFile(name = 'base.png', size = 10) {
  return new File([new Uint8Array(size)], name, { type: 'image/png' });
}

describe('V12 carta de unidad (servidor simulado)', () => {
  it('sin carta crea el borrador con If-Match de la unidad', async () => {
    let seen: { headers: Headers; body: unknown } | null = null;
    mockServer.use(
      authenticatedRefresh(),
      unitHandler(),
      http.get(`${base}/admin/units/${unit.id}/card`, () => problem(404, 'NOT_FOUND')),
      http.put(`${base}/admin/units/${unit.id}/card`, async ({ request }) => {
        seen = { headers: request.headers, body: await request.json() };
        return HttpResponse.json(card);
      }),
    );
    const user = userEvent.setup();
    renderApp([`/unidades/${unit.id}/carta`]);

    expect(await screen.findByText('Esta unidad aún no tiene carta')).toBeVisible();
    await user.type(screen.getByLabelText('Nombre'), 'Carta nueva');
    await user.type(screen.getByLabelText('Descripción'), 'Texto de la carta');
    await user.click(screen.getByRole('button', { name: 'Crear carta' }));

    await waitFor(() => expect(seen).not.toBeNull());
    expect(seen!.headers.get('if-match')).toBe('"v9"');
    expect(seen!.headers.get('idempotency-key')).toBeTruthy();
    expect(seen!.body).toEqual({
      nombre: 'Carta nueva',
      descripcion: 'Texto de la carta',
      imagenBaseMediaId: null,
      evoluciones: [],
    });
  });

  it('al editar conserva las evoluciones del borrador', async () => {
    let body: unknown = null;
    mockServer.use(
      authenticatedRefresh(),
      unitHandler(),
      http.get(`${base}/admin/units/${unit.id}/card`, () => HttpResponse.json(card)),
      http.put(`${base}/admin/units/${unit.id}/card`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ ...card, nombre: 'Renombrada' });
      }),
    );
    const user = userEvent.setup();
    renderApp([`/unidades/${unit.id}/carta`]);

    const name = await screen.findByLabelText('Nombre');
    await user.clear(name);
    await user.type(name, 'Renombrada');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => expect(body).not.toBeNull());
    expect(body).toEqual({
      nombre: 'Renombrada',
      descripcion: 'Descripción de la carta',
      imagenBaseMediaId: uuid(8001),
      evoluciones: [
        { etapa: 1, imagenMediaId: uuid(8002) },
        { etapa: 2, imagenMediaId: uuid(8003) },
      ],
    });
  });

  it('sube una imagen privada, la asocia y la guarda en la carta', async () => {
    let upload: { headers: Headers; form: FormData } | null = null;
    let body: Record<string, unknown> | null = null;
    mockServer.use(
      authenticatedRefresh(),
      unitHandler(),
      http.get(`${base}/admin/units/${unit.id}/card`, () => problem(404, 'NOT_FOUND')),
      http.post(`${base}/admin/media`, async ({ request }) => {
        upload = { headers: request.headers, form: await request.formData() };
        return HttpResponse.json(
          {
            id: uuid(8100),
            tipoContenido: 'image/png',
            bytes: 2048,
            creadoEn: '2026-11-30T20:00:00Z',
            ancho: 800,
            alto: 600,
          },
          { status: 201 },
        );
      }),
      http.put(`${base}/admin/units/${unit.id}/card`, async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json(card);
      }),
    );
    const user = userEvent.setup();
    renderApp([`/unidades/${unit.id}/carta`]);

    await user.type(await screen.findByLabelText('Nombre'), 'Carta');
    await user.type(screen.getByLabelText('Descripción'), 'Texto');
    await user.upload(screen.getByLabelText('Seleccionar archivo para Imagen base'), pngFile());
    await user.click(screen.getByRole('button', { name: 'Subir Imagen base' }));

    expect(await screen.findByText(/image\/png, 2\.0 KiB, 800 x 600 px/)).toBeVisible();
    expect(screen.getByRole('img', { name: 'Vista previa local de Imagen base' })).toBeVisible();
    expect(upload!.headers.get('idempotency-key')).toBeTruthy();
    expect(upload!.form.get('uso')).toBe('CARTA_BASE');
    expect(upload!.form.get('archivo')).toMatchObject({ type: 'image/png', size: 10 });

    await user.click(screen.getByRole('button', { name: 'Crear carta' }));
    await waitFor(() => expect(body).not.toBeNull());
    expect(body!.imagenBaseMediaId).toBe(uuid(8100));
  });

  it('rechaza localmente archivos de tipo o tamaño no admitidos', async () => {
    mockServer.use(
      authenticatedRefresh(),
      unitHandler(),
      http.get(`${base}/admin/units/${unit.id}/card`, () => problem(404, 'NOT_FOUND')),
    );
    const user = userEvent.setup({ applyAccept: false });
    renderApp([`/unidades/${unit.id}/carta`]);

    const input = await screen.findByLabelText('Seleccionar archivo para Imagen base');
    await user.upload(input, new File(['x'], 'doc.pdf', { type: 'application/pdf' }));
    expect(await screen.findByText('Usa una imagen PNG, JPEG o WebP.')).toBeVisible();
    expect(input).toBeInvalid();
    expect(input).toHaveAccessibleDescription(
      /PNG, JPEG o WebP de hasta 5 MiB.*Usa una imagen PNG/,
    );
    expect(screen.getByRole('button', { name: 'Subir Imagen base' })).toBeDisabled();

    await user.upload(input, pngFile('grande.png', 5 * 1024 * 1024 + 1));
    expect(await screen.findByText('La imagen supera el máximo de 5 MiB.')).toBeVisible();
  });

  it('muestra el rechazo del servidor al subir', async () => {
    mockServer.use(
      authenticatedRefresh(),
      unitHandler(),
      http.get(`${base}/admin/units/${unit.id}/card`, () => problem(404, 'NOT_FOUND')),
      http.post(`${base}/admin/media`, () =>
        problem(415, 'UNSUPPORTED_MEDIA_TYPE', { detail: 'El archivo no es una imagen válida.' }),
      ),
    );
    const user = userEvent.setup();
    renderApp([`/unidades/${unit.id}/carta`]);

    await user.upload(
      await screen.findByLabelText('Seleccionar archivo para Imagen base'),
      pngFile(),
    );
    await user.click(screen.getByRole('button', { name: 'Subir Imagen base' }));

    expect(await screen.findByText('El archivo no es una imagen válida.')).toBeVisible();
  });

  it('elimina el archivo subido en esta sesión y muestra MEDIA_IN_USE', async () => {
    let attempts = 0;
    mockServer.use(
      authenticatedRefresh(),
      unitHandler(),
      http.get(`${base}/admin/units/${unit.id}/card`, () => problem(404, 'NOT_FOUND')),
      http.post(`${base}/admin/media`, () =>
        HttpResponse.json(
          {
            id: uuid(8100),
            tipoContenido: 'image/png',
            bytes: 10,
            creadoEn: '2026-11-30T20:00:00Z',
            ancho: 10,
            alto: 10,
          },
          { status: 201 },
        ),
      ),
      http.delete(`${base}/admin/media/${uuid(8100)}`, () => {
        attempts += 1;
        return attempts === 1
          ? problem(409, 'MEDIA_IN_USE', { detail: 'El medio sigue referenciado.' })
          : new HttpResponse(null, { status: 204 });
      }),
    );
    const user = userEvent.setup();
    renderApp([`/unidades/${unit.id}/carta`]);

    await user.upload(
      await screen.findByLabelText('Seleccionar archivo para Imagen base'),
      pngFile(),
    );
    await user.click(screen.getByRole('button', { name: 'Subir Imagen base' }));
    await user.click(
      await screen.findByRole('button', { name: 'Eliminar archivo subido de Imagen base' }),
    );
    expect(await screen.findByText('El medio sigue referenciado.')).toBeVisible();

    await user.click(
      screen.getByRole('button', { name: 'Eliminar archivo subido de Imagen base' }),
    );
    expect(await screen.findByText('Sin imagen asociada.')).toBeVisible();
  });

  it('publica con motivo e If-Match de la carta', async () => {
    let seen: { headers: Headers; body: unknown } | null = null;
    mockServer.use(
      authenticatedRefresh(),
      unitHandler(),
      http.get(`${base}/admin/units/${unit.id}/card`, () => HttpResponse.json(card)),
      http.post(`${base}/admin/cards/${card.id}/publish`, async ({ request }) => {
        seen = { headers: request.headers, body: await request.json() };
        return HttpResponse.json({ ...card, estado: 'PUBLICADO', version: 7 });
      }),
    );
    const user = userEvent.setup();
    renderApp([`/unidades/${unit.id}/carta`]);

    await user.click(await screen.findByRole('button', { name: 'Publicar' }));
    const dialog = await screen.findByRole('dialog', { name: 'Publicar carta' });
    await user.type(within(dialog).getByLabelText('Motivo'), 'Imágenes y textos revisados');
    await user.click(within(dialog).getByRole('button', { name: 'Publicar' }));

    await waitFor(() => expect(seen).not.toBeNull());
    expect(seen!.headers.get('if-match')).toBe('"v6"');
    expect(seen!.body).toEqual({ motivo: 'Imágenes y textos revisados' });
  });

  it('muestra el rechazo del servidor al publicar una carta incompleta', async () => {
    mockServer.use(
      authenticatedRefresh(),
      unitHandler(),
      http.get(`${base}/admin/units/${unit.id}/card`, () => HttpResponse.json(card)),
      http.post(`${base}/admin/cards/${card.id}/publish`, () =>
        problem(422, 'INVALID_REQUEST', { detail: 'Faltan imágenes de evolución.' }),
      ),
    );
    const user = userEvent.setup();
    renderApp([`/unidades/${unit.id}/carta`]);

    await user.click(await screen.findByRole('button', { name: 'Publicar' }));
    const dialog = await screen.findByRole('dialog', { name: 'Publicar carta' });
    await user.type(within(dialog).getByLabelText('Motivo'), 'Imágenes y textos revisados');
    await user.click(within(dialog).getByRole('button', { name: 'Publicar' }));

    expect(await within(dialog).findByText('Faltan imágenes de evolución.')).toBeVisible();
  });

  it('un 412 al guardar conserva lo escrito', async () => {
    mockServer.use(
      authenticatedRefresh(),
      unitHandler(),
      http.get(`${base}/admin/units/${unit.id}/card`, () => HttpResponse.json(card)),
      http.put(`${base}/admin/units/${unit.id}/card`, () => problem(412, 'PRECONDITION_FAILED')),
    );
    const user = userEvent.setup();
    renderApp([`/unidades/${unit.id}/carta`]);

    const name = await screen.findByLabelText('Nombre');
    await user.clear(name);
    await user.type(name, 'Mi cambio');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(await screen.findByText('El recurso cambió mientras lo editabas')).toBeVisible();
    expect(screen.getByLabelText('Nombre')).toHaveValue('Mi cambio');
  });
});

describe('V13 evoluciones de carta (servidor simulado)', () => {
  function handlers(resource = card) {
    return [
      http.get(`${base}/admin/cards/${resource.id}`, () => HttpResponse.json(resource)),
      http.get(`${base}/admin/units/${resource.unidadId}`, () => HttpResponse.json(unit)),
    ];
  }

  it('muestra tres etapas con costo fijo y estado de compra', async () => {
    mockServer.use(authenticatedRefresh(), ...handlers());
    renderApp([`/cartas/${card.id}/evoluciones`]);

    expect(await screen.findByText(/Costo fijo: 150 gemas/)).toBeVisible();
    expect(screen.getByText(/Costo fijo: 300 gemas/)).toBeVisible();
    expect(screen.getByText(/Costo fijo: 500 gemas/)).toBeVisible();
    expect(screen.getAllByText('Compra habilitada')).toHaveLength(3);
  });

  it('guarda las etapas conservando el resto del borrador', async () => {
    let seen: { headers: Headers; body: unknown } | null = null;
    mockServer.use(
      authenticatedRefresh(),
      ...handlers(),
      http.put(`${base}/admin/units/${unit.id}/card`, async ({ request }) => {
        seen = { headers: request.headers, body: await request.json() };
        return HttpResponse.json(card);
      }),
      http.post(`${base}/admin/media`, () =>
        HttpResponse.json(
          {
            id: uuid(8200),
            tipoContenido: 'image/png',
            bytes: 10,
            creadoEn: '2026-11-30T20:00:00Z',
            ancho: 10,
            alto: 10,
          },
          { status: 201 },
        ),
      ),
    );
    const user = userEvent.setup();
    renderApp([`/cartas/${card.id}/evoluciones`]);

    await user.upload(
      await screen.findByLabelText('Seleccionar archivo para Imagen de la etapa 3'),
      pngFile('etapa3.png'),
    );
    await user.click(screen.getByRole('button', { name: 'Subir Imagen de la etapa 3' }));
    await screen.findByText(/image\/png/);
    await user.click(screen.getByRole('button', { name: 'Guardar evoluciones' }));

    await waitFor(() => expect(seen).not.toBeNull());
    expect(seen!.headers.get('if-match')).toBe('"v9"');
    expect(seen!.body).toEqual({
      nombre: card.nombre,
      descripcion: card.descripcion,
      imagenBaseMediaId: uuid(8001),
      evoluciones: [
        { etapa: 1, imagenMediaId: uuid(8002) },
        { etapa: 2, imagenMediaId: uuid(8003) },
        { etapa: 3, imagenMediaId: uuid(8200) },
      ],
    });
  });

  it('deshabilita la compra de una etapa con motivo e If-Match de la carta', async () => {
    let seen: { headers: Headers; body: unknown } | null = null;
    mockServer.use(
      authenticatedRefresh(),
      ...handlers(),
      http.post(`${base}/admin/cards/${card.id}/evolutions/2/disable`, async ({ request }) => {
        seen = { headers: request.headers, body: await request.json() };
        return HttpResponse.json(card);
      }),
    );
    const user = userEvent.setup();
    renderApp([`/cartas/${card.id}/evoluciones`]);

    await user.click(
      await screen.findByRole('button', { name: 'Deshabilitar compra de la etapa 2' }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Deshabilitar compra de la etapa 2',
    });
    await user.type(within(dialog).getByLabelText('Motivo'), 'Se corrige la ilustración');
    await user.click(within(dialog).getByRole('button', { name: 'Deshabilitar' }));

    await waitFor(() => expect(seen).not.toBeNull());
    expect(seen!.headers.get('if-match')).toBe('"v6"');
    expect(seen!.body).toEqual({ motivo: 'Se corrige la ilustración' });
  });

  it('habilita una etapa deshabilitada', async () => {
    const disabled = cardFixture({
      ...card,
      evoluciones: card.evoluciones.map((stage) =>
        stage.etapa === 1 ? { ...stage, habilitada: false } : stage,
      ),
    });
    let called = false;
    mockServer.use(
      authenticatedRefresh(),
      ...handlers(disabled),
      http.post(`${base}/admin/cards/${card.id}/evolutions/1/enable`, () => {
        called = true;
        return HttpResponse.json(card);
      }),
    );
    const user = userEvent.setup();
    renderApp([`/cartas/${card.id}/evoluciones`]);

    await user.click(await screen.findByRole('button', { name: 'Habilitar compra de la etapa 1' }));
    const dialog = await screen.findByRole('dialog', { name: 'Habilitar compra de la etapa 1' });
    await user.type(within(dialog).getByLabelText('Motivo'), 'Ilustración corregida ya');
    await user.click(within(dialog).getByRole('button', { name: 'Habilitar' }));

    await waitFor(() => expect(called).toBe(true));
  });

  it('avisa si dos etapas comparten imagen', async () => {
    const repeated = cardFixture({
      ...card,
      evoluciones: card.evoluciones.map((stage) =>
        stage.etapa === 3 ? { ...stage, imagenMediaId: uuid(8002) } : stage,
      ),
    });
    mockServer.use(authenticatedRefresh(), ...handlers(repeated));
    renderApp([`/cartas/${card.id}/evoluciones`]);

    expect(await screen.findByText('Imágenes repetidas')).toBeVisible();
  });

  it('informa que la carta no existe', async () => {
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/cards/${uuid(404)}`, () => problem(404, 'NOT_FOUND')),
    );
    renderApp([`/cartas/${uuid(404)}/evoluciones`]);

    expect(await screen.findByText('Recurso no encontrado')).toBeVisible();
  });
});

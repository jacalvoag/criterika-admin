import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { authenticatedRefresh, base, problem } from '@/test/auth-handlers';
import { legalDocumentFixture, uuid } from '@/test/fixtures';
import { renderApp } from '@/test/render-app';
import { mockServer } from '@/test/server';

const draft = legalDocumentFixture({ id: uuid(9501) });
const current = legalDocumentFixture({
  id: uuid(9502),
  version: '2026-10',
  publicadoEn: '2026-10-01T10:00:00Z',
  sha256: 'a'.repeat(64),
});
const old = legalDocumentFixture({
  id: uuid(9503),
  version: '2026-01',
  publicadoEn: '2026-01-01T10:00:00Z',
});

describe('V20 documentos legales (servidor simulado)', () => {
  it('distingue borrador, vigente e histórico', async () => {
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/legal/documents`, () =>
        HttpResponse.json({ items: [draft, current, old], nextCursor: null }),
      ),
    );
    renderApp(['/documentos-legales']);

    const table = await screen.findByRole('table', { name: 'Versiones de documentos legales' });
    expect(within(table).getByText('Borrador')).toBeVisible();
    expect(within(table).getByText('Vigente')).toBeVisible();
    expect(within(table).getByText('Histórico')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Nueva versión' })).toBeVisible();
  });
});

describe('V20 vigencia con lista incompleta', () => {
  it('no declara vigente ninguna versión si faltan páginas', async () => {
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/legal/documents`, () =>
        HttpResponse.json({ items: [old], nextCursor: 'siguiente' }),
      ),
    );
    renderApp(['/documentos-legales']);

    const table = await screen.findByRole('table', { name: 'Versiones de documentos legales' });
    expect(within(table).getByText('Publicado', { selector: '.badge' })).toBeVisible();
    expect(within(table).queryByText('Vigente')).toBeNull();
    expect(screen.getByText('Vigencia sin determinar')).toBeVisible();
  });
});

describe('V21 editor legal (servidor simulado)', () => {
  it('guarda un borrador nuevo con las finalidades y navega a su editor', async () => {
    let body: unknown = null;
    mockServer.use(
      authenticatedRefresh(),
      http.post(`${base}/admin/legal/documents`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(draft, { status: 201 });
      }),
      http.get(`${base}/admin/legal/documents/${draft.id}`, () => HttpResponse.json(draft)),
    );
    const user = userEvent.setup();
    renderApp(['/documentos-legales/nuevo']);

    await user.type(await screen.findByLabelText('Versión'), '2026-11');
    await user.type(
      screen.getByLabelText('Contenido (Markdown)'),
      '# Términos\n\nTexto suficiente para superar el mínimo de cincuenta caracteres exigido.',
    );
    await user.click(screen.getByRole('button', { name: 'Agregar finalidad' }));
    await user.type(screen.getByLabelText('Identificador de la finalidad 1'), 'operar_cuenta');
    await user.type(screen.getByLabelText('Descripción de la finalidad 1'), 'Operar la cuenta.');
    expect(screen.getByRole('heading', { name: 'Términos' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Guardar borrador' }));

    await waitFor(() => expect(body).not.toBeNull());
    expect(body).toMatchObject({
      tipo: 'TERMINOS',
      version: '2026-11',
      tipoCambio: 'EDITORIAL',
      finalidades: [{ id: 'operar_cuenta', descripcion: 'Operar la cuenta.', necesaria: true }],
    });
    expect(await screen.findByText('Borrador editable.')).toBeVisible();
  });

  it('asocia el error del servidor a la finalidad y propiedad exactas', async () => {
    mockServer.use(
      authenticatedRefresh(),
      http.post(`${base}/admin/legal/documents`, () =>
        problem(422, 'INVALID_REQUEST', {
          errors: [
            { path: 'finalidades.1.id', code: 'DUPLICATE', message: 'Identificador repetido.' },
            { path: 'finalidades', code: 'LIMIT', message: 'Revisa el conjunto.' },
            { path: 'campo_desconocido', code: 'X', message: 'Dato no reconocido.' },
          ],
        }),
      ),
    );
    const user = userEvent.setup();
    renderApp(['/documentos-legales/nuevo']);

    await user.type(await screen.findByLabelText('Versión'), '2026-11');
    await user.type(
      screen.getByLabelText('Contenido (Markdown)'),
      '# Términos\n\nTexto suficiente para superar el mínimo de cincuenta caracteres exigido.',
    );
    for (const index of [1, 2]) {
      await user.click(screen.getByRole('button', { name: 'Agregar finalidad' }));
      await user.type(
        screen.getByLabelText(`Identificador de la finalidad ${index}`),
        `operar_${index}`,
      );
      await user.type(screen.getByLabelText(`Descripción de la finalidad ${index}`), 'Operar.');
    }
    await user.click(screen.getByRole('button', { name: 'Guardar borrador' }));

    const second = await screen.findByLabelText('Identificador de la finalidad 2');
    await waitFor(() => expect(second).toBeInvalid());
    expect(second).toHaveAccessibleDescription('Identificador repetido.');
    expect(screen.getByLabelText('Identificador de la finalidad 1')).toBeValid();
    expect(screen.getByText('Revisa el conjunto.')).toBeVisible();
    expect(screen.getByText('Dato no reconocido.')).toBeVisible();
  });

  it('rechaza contenido demasiado corto antes de enviar', async () => {
    mockServer.use(authenticatedRefresh());
    const user = userEvent.setup();
    renderApp(['/documentos-legales/nuevo']);

    await user.type(await screen.findByLabelText('Versión'), '2026-11');
    await user.type(screen.getByLabelText('Contenido (Markdown)'), 'corto');
    await user.click(screen.getByRole('button', { name: 'Guardar borrador' }));
    expect(
      await screen.findByText('El contenido debe tener al menos 50 caracteres.'),
    ).toBeVisible();
  });

  it('publica con motivo, If-Match y reautenticación reutilizando la clave', async () => {
    const keys: (string | null)[] = [];
    let confirmed = false;
    let seen: { ifMatch: string | null; body: unknown } | null = null;
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/legal/documents/${draft.id}`, () => HttpResponse.json(draft)),
      http.post(`${base}/admin/legal/documents/${draft.id}/publish`, async ({ request }) => {
        keys.push(request.headers.get('idempotency-key'));
        if (!confirmed) return problem(403, 'REAUTHENTICATION_REQUIRED');
        seen = { ifMatch: request.headers.get('if-match'), body: await request.json() };
        return HttpResponse.json({ ...draft, publicadoEn: '2026-11-30T20:00:00Z' });
      }),
      http.post(`${base}/auth/reauthentications`, () => {
        confirmed = true;
        return HttpResponse.json({
          confirmadaEn: '2026-11-30T20:00:00Z',
          validaHasta: '2026-11-30T20:05:00Z',
        });
      }),
    );
    const user = userEvent.setup();
    renderApp([`/documentos-legales/${draft.id}`]);

    await user.click(await screen.findByRole('button', { name: 'Publicar versión' }));
    const dialog = await screen.findByRole('dialog', { name: 'Publicar versión legal' });
    await user.type(within(dialog).getByLabelText('Motivo'), 'Revisión jurídica aprobada');
    await user.click(within(dialog).getByRole('button', { name: 'Publicar' }));

    const reauth = await screen.findByRole('dialog', { name: 'Confirma tu identidad' });
    await user.type(within(reauth).getByLabelText('Contraseña'), 'clave-de-prueba-123');
    await user.click(within(reauth).getByRole('button', { name: 'Confirmar' }));

    await waitFor(() => expect(seen).not.toBeNull());
    expect(keys[0]).toBe(keys[1]);
    expect(seen!.ifMatch).toBe('"v2"');
    expect(seen!.body).toEqual({ motivo: 'Revisión jurídica aprobada' });
  });

  it('muestra una versión publicada en solo lectura', async () => {
    mockServer.use(
      authenticatedRefresh(),
      http.get(`${base}/admin/legal/documents/${current.id}`, () => HttpResponse.json(current)),
    );
    renderApp([`/documentos-legales/${current.id}`]);

    expect(await screen.findByText(/Versión publicada: solo lectura/)).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Publicar versión' })).toBeNull();
    expect(screen.getByText('a'.repeat(64))).toBeVisible();
  });
});

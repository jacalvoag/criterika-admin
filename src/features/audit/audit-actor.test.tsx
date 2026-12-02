import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { auditEventFixture } from '@/test/fixtures';
import { AuditPage } from './AuditPage';
import type { AuditEvent } from './api';

const queries = vi.hoisted(() => ({ list: vi.fn(), detail: vi.fn() }));
vi.mock('@/shared/api/queries', () => ({
  useCursorList: queries.list,
  useAdminResource: queries.detail,
}));

function showEvents(events: AuditEvent[]) {
  queries.list.mockReturnValue({
    items: events,
    isPending: false,
    error: null,
    hasNextPage: false,
  });
  queries.detail.mockReturnValue({ data: { data: events[0] }, isPending: false, error: null });
  render(<AuditPage />);
  return screen.getByRole('table', { name: 'Eventos de auditoría' });
}

describe('Identidad del autor en auditoría (consultas simuladas)', () => {
  it('muestra autores distintos en la tabla y el nombre e identificador en el detalle', async () => {
    const first = auditEventFixture({ id: 'uno', administradorNombre: 'Autora Uno' });
    const table = showEvents([
      first,
      auditEventFixture({ id: 'dos', administradorNombre: 'Autor Dos' }),
    ]);
    expect(within(table).getByText('Autora Uno')).toBeVisible();
    expect(within(table).getByText('Autor Dos')).toBeVisible();
    await userEvent
      .setup()
      .click(within(table).getAllByRole('button', { name: /^Ver detalle/ })[0]!);
    const detail = screen.getByRole('dialog', { name: 'Detalle del evento' });
    expect(within(detail).getByText('Autora Uno')).toBeVisible();
    expect(within(detail).getByText(first.administradorId!)).toBeVisible();
  });

  it('conserva el identificador para nombres ausentes y respuestas del backend anterior', () => {
    const table = showEvents([
      auditEventFixture({ id: 'nulo', administradorNombre: null }),
      auditEventFixture({ id: 'anterior', administradorNombre: undefined }),
      auditEventFixture({ id: 'vacio', administradorNombre: '  ' }),
    ]);
    const id = auditEventFixture().administradorId;
    expect(within(table).getAllByText(`Administrador (${id})`)).toHaveLength(3);
  });

  it('conserva las etiquetas de actores no administrativos', () => {
    const table = showEvents([
      auditEventFixture({
        id: 's',
        actorTipo: 'SISTEMA',
        administradorId: null,
        administradorNombre: null,
      }),
      auditEventFixture({
        id: 'm',
        actorTipo: 'MANTENIMIENTO',
        administradorId: null,
        administradorNombre: null,
      }),
      auditEventFixture({
        id: 'j',
        actorTipo: 'JUGADOR',
        administradorId: null,
        administradorNombre: null,
      }),
    ]);
    for (const label of ['Sistema', 'Mantenimiento', 'Jugador']) {
      expect(within(table).getByText(label)).toBeVisible();
    }
  });
});

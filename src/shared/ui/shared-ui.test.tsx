import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmDialog } from './ConfirmDialog';
import { DataTable } from './DataTable';
import { StatusBadge } from './StatusBadge';
import { Tabs } from './Tabs';

describe('DataTable', () => {
  it('usa encabezados de columna con scope y un título accesible', () => {
    render(
      <DataTable
        caption="Unidades"
        columns={[{ id: 'n', header: 'Nombre', cell: (row: { n: string }) => row.n }]}
        rows={[{ n: 'Uno' }]}
        rowKey={(row) => row.n}
      />,
    );

    expect(screen.getByRole('table', { name: 'Unidades' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Nombre' })).toHaveAttribute('scope', 'col');
    expect(screen.getByRole('cell', { name: 'Uno' })).toBeInTheDocument();
  });
});

describe('StatusBadge', () => {
  it('comunica el estado con texto y no solo con color', () => {
    render(<StatusBadge label="Publicado" tone="success" />);
    expect(screen.getByText('Publicado')).toBeVisible();
  });
});

describe('ConfirmDialog', () => {
  it('exige un motivo dentro de los límites antes de confirmar', async () => {
    const onConfirm = vi.fn(() => Promise.resolve());
    const user = userEvent.setup();
    render(
      <ConfirmDialog
        title="Publicar"
        description="Se publicará."
        confirmLabel="Publicar"
        requireReason
        onConfirm={onConfirm}
        onClose={() => undefined}
      />,
    );

    await user.type(screen.getByLabelText('Motivo'), 'corto');
    await user.click(screen.getByRole('button', { name: 'Publicar' }));
    expect(screen.getByText('Escribe entre 10 y 500 caracteres.')).toBeVisible();
    expect(onConfirm).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText('Motivo'), ' motivo suficiente');
    await user.click(screen.getByRole('button', { name: 'Publicar' }));
    await waitFor(() => expect(onConfirm).toHaveBeenCalledWith('corto motivo suficiente'));
  });

  it('muestra el error del servidor y no se cierra', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(
      <ConfirmDialog
        title="Eliminar"
        description="Se eliminará."
        confirmLabel="Eliminar"
        onConfirm={() => Promise.reject(new Error('x'))}
        onClose={onClose}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Eliminar' }));

    expect(await screen.findByRole('alert')).toBeVisible();
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe('Tabs', () => {
  it('navega con flechas y mantiene un solo panel visible', async () => {
    const user = userEvent.setup();
    render(
      <Tabs
        label="Secciones"
        tabs={[
          { id: 'a', label: 'Uno', content: <p>Contenido uno</p> },
          { id: 'b', label: 'Dos', content: <p>Contenido dos</p> },
        ]}
      />,
    );

    await user.click(screen.getByRole('tab', { name: 'Uno' }));
    await user.keyboard('{ArrowRight}');

    expect(screen.getByRole('tab', { name: 'Dos' })).toHaveFocus();
    expect(screen.getByRole('tab', { name: 'Dos' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Contenido dos')).toBeVisible();
    expect(screen.queryByText('Contenido uno')).not.toBeInTheDocument();
  });
});

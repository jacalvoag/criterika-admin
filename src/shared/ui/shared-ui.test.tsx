import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmDialog } from './ConfirmDialog';
import { DataTable } from './DataTable';
import { TextField } from './TextField';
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

describe('ConfirmDialog accesible', () => {
  it('lleva el foco al motivo inválido y lo asocia con ayuda y error sin alertas duplicadas', async () => {
    const onConfirm = vi.fn(() => Promise.resolve());
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(
      <ConfirmDialog
        title="Publicar"
        description="Se publicará."
        confirmLabel="Publicar"
        requireReason
        onConfirm={onConfirm}
        onClose={onClose}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Publicar' }));

    const reason = screen.getByLabelText('Motivo');
    expect(reason).toHaveFocus();
    expect(reason).toBeInvalid();
    expect(reason).toHaveAccessibleDescription(
      /Entre 10 y 500 caracteres.*Escribe entre 10 y 500 caracteres\./,
    );
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(onConfirm).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('conserva el texto y muestra en el motivo el rechazo del servidor', async () => {
    const { ApiError } = await import('@/shared/http/problem');
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(
      <ConfirmDialog
        title="Publicar"
        description="Se publicará."
        confirmLabel="Publicar"
        requireReason
        onConfirm={() =>
          Promise.reject(
            new ApiError({
              status: 422,
              code: 'INVALID_REQUEST',
              fieldIssues: [{ path: 'motivo', code: 'X', message: 'Motivo no aceptado.' }],
            }),
          )
        }
        onClose={onClose}
      />,
    );

    await user.type(screen.getByLabelText('Motivo'), 'motivo de prueba largo');
    await user.click(screen.getByRole('button', { name: 'Publicar' }));

    const reason = screen.getByLabelText('Motivo');
    await waitFor(() => expect(reason).toHaveFocus());
    expect(reason).toHaveValue('motivo de prueba largo');
    expect(reason).toHaveAccessibleDescription(/Motivo no aceptado\./);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('comunica el estado pendiente en una región de estado', async () => {
    let finish: () => void = () => undefined;
    const user = userEvent.setup();
    render(
      <ConfirmDialog
        title="Eliminar"
        description="Se eliminará."
        confirmLabel="Eliminar"
        onConfirm={() => new Promise<void>((resolve) => (finish = resolve))}
        onClose={() => undefined}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Eliminar' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Procesando la operación…');
    finish();
  });
});

describe('TextField', () => {
  it('combina ayuda, error y asociaciones externas sin sobrescribirlas', () => {
    render(
      <>
        <p id="externa">Aviso externo</p>
        <TextField label="Nombre" hint="Ayuda" error="Error" aria-describedby="externa" />
      </>,
    );

    const field = screen.getByLabelText('Nombre');
    expect(field).toBeInvalid();
    expect(field).toHaveAccessibleDescription('Ayuda Error Aviso externo');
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

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { LoadMore } from '@/shared/ui/LoadMore';

function Pages() {
  const [pages, setPages] = useState(1);
  return (
    <div>
      <ul>
        {Array.from({ length: pages }, (_, index) => (
          <li key={index}>Fila {index + 1}</li>
        ))}
      </ul>
      <LoadMore
        hasMore={pages < 2}
        isLoading={false}
        count={pages + 1}
        onLoadMore={() => setPages(2)}
      />
    </div>
  );
}

describe('LoadMore', () => {
  it('comunica la finalización y conserva el foco cuando el botón desaparece', async () => {
    const user = userEvent.setup();
    render(<Pages />);

    await user.click(screen.getByRole('button', { name: 'Cargar más' }));

    expect(screen.queryByRole('button', { name: 'Cargar más' })).toBeNull();
    await waitFor(() =>
      expect(screen.getByText('Se cargaron todos los resultados.')).toHaveFocus(),
    );
    expect(screen.getAllByText(/Se cargaron todos los resultados/).length).toBeGreaterThan(0);
  });
});

function Opener() {
  const [open, setOpen] = useState(false);
  const [removed, setRemoved] = useState(false);
  return (
    <main>
      <section aria-labelledby="titulo-seccion">
        <h2 id="titulo-seccion">Sección de datos</h2>
        {removed ? null : (
          <button type="button" onClick={() => setOpen(true)}>
            Consultar
          </button>
        )}
      </section>
      {open ? (
        <ConfirmDialog
          title="Confirmar"
          description="Descripción"
          confirmLabel="Aceptar"
          onConfirm={async () => setRemoved(true)}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </main>
  );
}

describe('foco al cerrar un diálogo', () => {
  it('devuelve el foco al disparador al cancelar', async () => {
    const user = userEvent.setup();
    render(<Opener />);
    const trigger = screen.getByRole('button', { name: 'Consultar' });
    await user.click(trigger);
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(trigger).toHaveFocus();
  });

  it('usa el encabezado de la sección cuando la operación retiró el disparador', async () => {
    const user = userEvent.setup();
    render(<Opener />);
    await user.click(screen.getByRole('button', { name: 'Consultar' }));
    await user.click(screen.getByRole('button', { name: 'Aceptar' }));

    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Sección de datos' })).toHaveFocus(),
    );
  });
});
